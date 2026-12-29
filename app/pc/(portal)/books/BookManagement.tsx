'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createBook, deleteBook, getBook, updateBook } from './actions';
import type { AuthorData } from './AuthorManagement';
import type { BookFilters } from './BooksManagementTabs';

export interface BookData {
  id: number;
  name: string;
  authorId: number | null;
  link: string | null;
  note: string | null;
  genre: number;
  isAdult: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

interface BookManagementProps {
  initialBooks: BookData[];
  authors: AuthorData[];
  initialFilters: BookFilters;
}

const genres = [
  { value: 1, label: '技術書' },
  { value: 2, label: '漫画' },
  { value: 3, label: '小説' },
  { value: 4, label: '写真集' },
  { value: 99, label: 'その他' },
] as const;

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

export default function BookManagement({
  initialBooks,
  authors,
  initialFilters,
}: BookManagementProps) {
  const router = useRouter();
  const [selectedBook, setSelectedBook] = useState<BookData | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [authorId, setAuthorId] = useState('');
  const [genre, setGenre] = useState('1');
  const [link, setLink] = useState('');
  const [note, setNote] = useState('');
  const [isAdult, setIsAdult] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [filterGenre, setFilterGenre] = useState(initialFilters.genre);
  const [filterAuthorId, setFilterAuthorId] = useState(initialFilters.authorId);
  const [filterIsAdult, setFilterIsAdult] = useState(initialFilters.isAdult);
  const authorNames = new Map(authors.map((author) => [author.id, author.name]));
  const hasActiveFilters = Boolean(
    filterGenre || filterAuthorId || filterIsAdult,
  );

  const resetForm = () => {
    setName('');
    setAuthorId('');
    setGenre('1');
    setLink('');
    setNote('');
    setIsAdult(false);
  };

  const startCreate = () => {
    setSelectedBook(null);
    setIsCreating(true);
    setIsEditing(false);
    resetForm();
    setError('');
  };

  const selectBook = async (book: BookData) => {
    setSelectedBook(null);
    setIsCreating(false);
    setIsEditing(false);
    setError('');
    setDetailLoading(true);

    try {
      const result = await getBook(book.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedBook(result.book);
      setName(result.book.name);
      setAuthorId(
        result.book.authorId === null ? '' : String(result.book.authorId),
      );
      setGenre(String(result.book.genre));
      setLink(result.book.link ?? '');
      setNote(result.book.note ?? '');
      setIsAdult(result.book.isAdult);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : '本の詳細の取得に失敗しました。',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const startEditing = () => {
    if (!selectedBook) return;
    setName(selectedBook.name);
    setAuthorId(
      selectedBook.authorId === null ? '' : String(selectedBook.authorId),
    );
    setGenre(String(selectedBook.genre));
    setLink(selectedBook.link ?? '');
    setNote(selectedBook.note ?? '');
    setIsAdult(selectedBook.isAdult);
    setIsEditing(true);
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');

    const input = {
      name,
      authorId: Number(authorId),
      genre: Number(genre),
      link,
      note,
      isAdult,
    };

    try {
      const result = isCreating
        ? await createBook(input)
        : selectedBook
          ? await updateBook(selectedBook.id, {
              ...input,
              version: selectedBook.version,
            })
          : null;

      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }

      setSelectedBook(result.book);
      setAuthorId(
        result.book.authorId === null ? '' : String(result.book.authorId),
      );
      setGenre(String(result.book.genre));
      setLink(result.book.link ?? '');
      setNote(result.book.note ?? '');
      setIsAdult(result.book.isAdult);
      setIsCreating(false);
      setIsEditing(false);
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : '通信に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const handleDelete = async () => {
    if (
      !selectedBook ||
      !window.confirm(`「${selectedBook.name}」を削除しますか？`)
    ) {
      return;
    }

    setPending(true);
    setError('');
    try {
      const result = await deleteBook(selectedBook.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedBook(null);
      resetForm();
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : '本の削除に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const authorLabel = (id: number | null) => {
    if (id === null) return '未設定';
    return authorNames.get(id) ?? `不明 (#${id})`;
  };

  const genreLabel = (value: number) =>
    genres.find((item) => item.value === value)?.label ?? `不明 (#${value})`;

  const updateFilters = (filter: keyof BookFilters, value: string) => {
    const nextFilters = {
      genre: filter === 'genre' ? value : filterGenre,
      authorId: filter === 'authorId' ? value : filterAuthorId,
      isAdult: filter === 'isAdult' ? value : filterIsAdult,
    };
    setFilterGenre(nextFilters.genre);
    setFilterAuthorId(nextFilters.authorId);
    setFilterIsAdult(nextFilters.isAdult);
    setSelectedBook(null);
    setError('');

    const query = new URLSearchParams();
    if (nextFilters.genre) query.set('genre', nextFilters.genre);
    if (nextFilters.authorId) query.set('authorId', nextFilters.authorId);
    if (nextFilters.isAdult) query.set('isAdult', nextFilters.isAdult);
    const search = query.toString();
    router.replace(search ? `/pc/books?${search}` : '/pc/books', {
      scroll: false,
    });
  };

  const filtersDisabled =
    isCreating || isEditing || pending || detailLoading;
  const isDetailOpen =
    isCreating ||
    isEditing ||
    selectedBook !== null ||
    detailLoading ||
    Boolean(error);

  return (
    <div
      className={`grid grid-cols-1 gap-6 transition-[grid-template-columns] duration-300 ease-in-out ${
        isDetailOpen
          ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]'
          : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'
      }`}
    >
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">本一覧</h2>
              <p className="mt-1 text-sm text-slate-500">
                {initialBooks.length} 件
              </p>
            </div>
            <button
              type="button"
              disabled={detailLoading}
              onClick={startCreate}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              登録
            </button>
          </div>
          <div className="mt-4 flex items-end gap-3">
            <label className="text-xs font-medium text-slate-600">
              ジャンル
              <select
                value={filterGenre}
                disabled={filtersDisabled}
                onChange={(event) => updateFilters('genre', event.target.value)}
                className="ml-2 rounded-lg border border-slate-300 px-2 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
              >
                <option value="">すべて</option>
                {genres.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">
              著者
              <select
                value={filterAuthorId}
                disabled={filtersDisabled}
                onChange={(event) =>
                  updateFilters('authorId', event.target.value)
                }
                className="ml-2 max-w-48 rounded-lg border border-slate-300 px-2 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
              >
                <option value="">すべて</option>
                {authors.map((author) => (
                  <option key={author.id} value={author.id}>
                    {author.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">
              成人向け
              <select
                value={filterIsAdult}
                disabled={filtersDisabled}
                onChange={(event) =>
                  updateFilters('isAdult', event.target.value)
                }
                className="ml-2 rounded-lg border border-slate-300 px-2 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
              >
                <option value="">すべて</option>
                <option value="false">一般</option>
                <option value="true">成人向け</option>
              </select>
            </label>
          </div>
        </div>

        {initialBooks.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">ID</th>
                  <th className="px-3 py-2 font-medium">本の名前</th>
                  <th className="px-3 py-2 font-medium">著者</th>
                  <th className="px-3 py-2 font-medium">ジャンル</th>
                  <th className="px-3 py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialBooks.map((book) => (
                  <tr key={book.id}>
                    <td className="px-3 py-3 text-slate-500">{book.id}</td>
                    <td className="px-3 py-3 font-medium text-slate-800">
                      {book.name}
                      {book.isAdult && (
                        <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-xs text-red-700">
                          成人向け
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {authorLabel(book.authorId)}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {genreLabel(book.genre)}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={detailLoading}
                        onClick={() => selectBook(book)}
                        className="font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50"
                      >
                        詳細
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            {hasActiveFilters
              ? '条件に一致する本はありません。'
              : '本はまだ登録されていません。'}
          </p>
        )}
      </section>

      <div
        inert={!isDetailOpen}
        className={`sticky top-4 min-w-0 self-start overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${
          isDetailOpen
            ? 'translate-x-0 opacity-100'
            : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'
        }`}
      >
        <section className="min-w-[18rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              {isCreating ? '本の登録' : isEditing ? '本の更新' : '詳細'}
            </h2>
            {selectedBook && !isEditing && !isCreating && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={startEditing}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  編集
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={handleDelete}
                  className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  削除
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedBook(null);
                setIsCreating(false);
                setIsEditing(false);
                setError('');
                resetForm();
              }}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              閉じる
            </button>
          </div>

        {isCreating || isEditing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <label className="block text-sm font-medium text-slate-700">
              本の名前
              <input
                required
                minLength={1}
                maxLength={50}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              著者
              <select
                required
                value={authorId}
                onChange={(event) => setAuthorId(event.target.value)}
                className={inputClass}
              >
                <option value="">著者を選択してください</option>
                {authors.map((author) => (
                  <option key={author.id} value={author.id}>
                    {author.name}
                  </option>
                ))}
              </select>
              {authors.length === 0 && (
                <span className="mt-1 block text-xs text-amber-700">
                  本を登録するには、先に著者を登録してください。
                </span>
              )}
            </label>
            <label className="block text-sm font-medium text-slate-700">
              ジャンル
              <select
                required
                value={genre}
                onChange={(event) => setGenre(event.target.value)}
                className={inputClass}
              >
                {genres.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              URL
              <input
                type="url"
                maxLength={255}
                value={link}
                onChange={(event) => setLink(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              メモ
              <textarea
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={isAdult}
                onChange={(event) => setIsAdult(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              成人向け
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={pending || authors.length === 0}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {pending ? '保存中...' : '保存'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setIsEditing(false);
                  setError('');
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                キャンセル
              </button>
            </div>
          </form>
        ) : selectedBook ? (
          <dl className="space-y-4 text-sm">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
                {error}
              </p>
            )}
            <div>
              <dt className="text-slate-500">本ID</dt>
              <dd className="mt-1 font-medium">{selectedBook.id}</dd>
            </div>
            <div>
              <dt className="text-slate-500">本の名前</dt>
              <dd className="mt-1 font-medium">{selectedBook.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">著者</dt>
              <dd className="mt-1">{authorLabel(selectedBook.authorId)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">ジャンル</dt>
              <dd className="mt-1">{genreLabel(selectedBook.genre)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">URL</dt>
              <dd className="mt-1 break-all">
                {selectedBook.link ? (
                  <a
                    href={selectedBook.link}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {selectedBook.link}
                  </a>
                ) : (
                  '未設定'
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">メモ</dt>
              <dd className="mt-1 whitespace-pre-wrap">
                {selectedBook.note || '未設定'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">成人向け</dt>
              <dd className="mt-1">{selectedBook.isAdult ? 'はい' : 'いいえ'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">作成日時 / 作成者ID</dt>
              <dd className="mt-1">
                {new Date(selectedBook.createdAt).toLocaleString('ja-JP')} /{' '}
                {selectedBook.createdBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">最終更新日時 / 更新者ID</dt>
              <dd className="mt-1">
                {new Date(selectedBook.updatedAt).toLocaleString('ja-JP')} /{' '}
                {selectedBook.updatedBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">バージョン</dt>
              <dd className="mt-1">{selectedBook.version}</dd>
            </div>
          </dl>
        ) : (
          <>
            {error && (
              <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
              {detailLoading
                ? '詳細を読み込み中...'
                : '一覧から本を選択してください。'}
            </p>
          </>
        )}
        </section>
      </div>
    </div>
  );
}
