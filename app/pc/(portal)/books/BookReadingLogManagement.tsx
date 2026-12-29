'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  createBookReadingLog,
  deleteBookReadingLog,
  getBookReadingLog,
  updateBookReadingLog,
} from './actions';
import type { BookReadingLogData } from './actions';
import type { BookData } from './BookManagement';

interface BookReadingLogManagementProps {
  initialLogs: BookReadingLogData[];
  books: BookData[];
}

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

function localDateString() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function BookReadingLogManagement({
  initialLogs,
  books,
}: BookReadingLogManagementProps) {
  const router = useRouter();
  const [selectedLog, setSelectedLog] = useState<BookReadingLogData | null>(
    null,
  );
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [bookId, setBookId] = useState('');
  const [readDate, setReadDate] = useState('');
  const [memo, setMemo] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const bookNames = new Map(books.map((book) => [book.id, book.name]));

  const setForm = (log: BookReadingLogData) => {
    setBookId(String(log.bookId));
    setReadDate(log.readDate.slice(0, 10));
    setMemo(log.memo ?? '');
  };

  const resetForm = () => {
    setBookId('');
    setReadDate(localDateString());
    setMemo('');
  };

  const startCreate = () => {
    setSelectedLog(null);
    setIsCreating(true);
    setIsEditing(false);
    resetForm();
    setError('');
  };

  const selectLog = async (item: BookReadingLogData) => {
    setSelectedLog(null);
    setIsCreating(false);
    setIsEditing(false);
    setError('');
    setDetailLoading(true);

    try {
      const result = await getBookReadingLog(item.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedLog(result.readingLog);
      setForm(result.readingLog);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : '読書履歴の取得に失敗しました。',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const startEditing = () => {
    if (!selectedLog) return;
    setForm(selectedLog);
    setIsEditing(true);
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');

    const input = {
      bookId: Number(bookId),
      readDate,
      memo,
    };

    try {
      const result = isCreating
        ? await createBookReadingLog(input)
        : selectedLog
          ? await updateBookReadingLog(selectedLog.id, {
              ...input,
              version: selectedLog.version,
            })
          : null;

      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }

      setSelectedLog(result.readingLog);
      setForm(result.readingLog);
      setIsCreating(false);
      setIsEditing(false);
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : '読書履歴の保存に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const handleDelete = async () => {
    if (
      !selectedLog ||
      !window.confirm(
        `${selectedLog.readDate} の読書履歴を削除しますか？`,
      )
    ) {
      return;
    }

    setPending(true);
    setError('');
    try {
      const result = await deleteBookReadingLog(selectedLog.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedLog(null);
      resetForm();
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : '読書履歴の削除に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const bookTitle = (id: number) => bookNames.get(id) ?? `不明 (#${id})`;

  const isDetailOpen = isCreating || isEditing || selectedLog !== null || detailLoading || Boolean(error);

  return (
    <div className={`grid gap-6 transition-[grid-template-columns] duration-300 ease-in-out grid-cols-1 ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">読書履歴一覧</h2>
            <p className="mt-1 text-sm text-slate-500">
              {initialLogs.length} 件
            </p>
          </div>
          <button
            type="button"
            disabled={detailLoading || books.length === 0}
            onClick={startCreate}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            登録
          </button>
        </div>

        {initialLogs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">読書日</th>
                  <th className="px-3 py-2 font-medium">本</th>
                  <th className="px-3 py-2 font-medium">メモ</th>
                  <th className="px-3 py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {log.readDate}
                    </td>
                    <td className="min-w-40 px-3 py-3 font-medium text-slate-800">
                      {bookTitle(log.bookId)}
                    </td>
                    <td className="max-w-64 whitespace-pre-wrap break-words px-3 py-3 text-slate-600">
                      {log.memo || '—'}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={detailLoading}
                        onClick={() => selectLog(log)}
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
            読書履歴はまだ登録されていません。
          </p>
        )}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[20rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            {isCreating ? '読書履歴登録' : isEditing ? '読書履歴更新' : '詳細'}
          </h2>
          {selectedLog && !isEditing && !isCreating && (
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

            <button type="button" onClick={() => { setSelectedLog(null); setIsCreating(false); setIsEditing(false); setError(''); } } className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">閉じる</button></div>

        {isCreating || isEditing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}
            <label className="block text-sm font-medium text-slate-700">
              本
              <select
                required
                value={bookId}
                onChange={(event) => setBookId(event.target.value)}
                className={inputClass}
              >
                <option value="">本を選択してください</option>
                {books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              読書日
              <input
                type="date"
                required
                value={readDate}
                onChange={(event) => setReadDate(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              メモ
              <textarea
                value={memo}
                onChange={(event) => setMemo(event.target.value)}
                rows={5}
                className={inputClass}
              />
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={pending || books.length === 0}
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
        ) : selectedLog ? (
          <dl className="space-y-4 text-sm">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
                {error}
              </p>
            )}
            <div>
              <dt className="text-slate-500">本</dt>
              <dd className="mt-1">{bookTitle(selectedLog.bookId)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">読書日</dt>
              <dd className="mt-1">{selectedLog.readDate}</dd>
            </div>
            <div>
              <dt className="text-slate-500">メモ</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words">
                {selectedLog.memo || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">作成日時 / 作成者ID</dt>
              <dd className="mt-1">
                {new Date(selectedLog.createdAt).toLocaleString('ja-JP')} /{' '}
                {selectedLog.createdBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">最終更新日時 / 更新者ID</dt>
              <dd className="mt-1">
                {new Date(selectedLog.updatedAt).toLocaleString('ja-JP')} /{' '}
                {selectedLog.updatedBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">バージョン</dt>
              <dd className="mt-1">{selectedLog.version}</dd>
            </div>
          </dl>
        ) : (
          <>
            {error && (
              <p
                role="alert"
                className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}
            <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
              {detailLoading
                ? '詳細を読み込み中...'
                : '一覧から読書履歴を選択してください。'}
            </p>
          </>
        )}
      </section>
      </div>
    </div>
  );
}
