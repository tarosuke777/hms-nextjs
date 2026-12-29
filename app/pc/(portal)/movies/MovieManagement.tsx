'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  createMovie,
  deleteMovie,
  getMovie,
  updateMovie,
} from './actions';

export interface MovieData {
  id: number;
  name: string;
  castId: number | null;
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

export interface CastOption {
  id: number;
  name: string;
}

export interface MovieGenre {
  code: number;
  label: string;
}

interface MovieManagementProps {
  initialMovies: MovieData[];
  casts: CastOption[];
  genres: MovieGenre[];
}

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

export default function MovieManagement({
  initialMovies,
  casts,
  genres,
}: MovieManagementProps) {
  const router = useRouter();
  const [selectedMovie, setSelectedMovie] = useState<MovieData | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [castId, setCastId] = useState('');
  const [genre, setGenre] = useState('');
  const [link, setLink] = useState('');
  const [note, setNote] = useState('');
  const [isAdult, setIsAdult] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const castNames = new Map(casts.map((cast) => [cast.id, cast.name]));
  const genreLabels = new Map(genres.map((item) => [item.code, item.label]));

  const startCreate = () => {
    setSelectedMovie(null);
    setIsCreating(true);
    setIsEditing(false);
    setName('');
    setCastId('');
    setGenre(genres[0] ? String(genres[0].code) : '');
    setLink('');
    setNote('');
    setIsAdult(false);
    setError('');
  };

  const selectMovie = async (item: MovieData) => {
    setSelectedMovie(null);
    setIsCreating(false);
    setIsEditing(false);
    setError('');
    setDetailLoading(true);

    try {
      const result = await getMovie(item.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedMovie(result.movie);
      setName(result.movie.name);
      setCastId(result.movie.castId === null ? '' : String(result.movie.castId));
      setGenre(String(result.movie.genre));
      setLink(result.movie.link ?? '');
      setNote(result.movie.note ?? '');
      setIsAdult(result.movie.isAdult);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : '動画詳細の取得に失敗しました。',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const startEditing = () => {
    if (!selectedMovie) return;
    setName(selectedMovie.name);
    setCastId(
      selectedMovie.castId === null ? '' : String(selectedMovie.castId),
    );
    setGenre(String(selectedMovie.genre));
    setLink(selectedMovie.link ?? '');
    setNote(selectedMovie.note ?? '');
    setIsAdult(selectedMovie.isAdult);
    setIsEditing(true);
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');

    const parsedCastId = castId === '' ? undefined : Number(castId);
    const input = {
      name,
      genre: Number(genre),
      ...(parsedCastId === undefined ? {} : { castId: parsedCastId }),
      link,
      note,
      isAdult,
    };

    try {
      const result = isCreating
        ? await createMovie(input)
        : selectedMovie
          ? await updateMovie(selectedMovie.id, {
              ...input,
              version: selectedMovie.version,
            })
          : null;

      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }

      setSelectedMovie(result.movie);
      setCastId(
        result.movie.castId === null ? '' : String(result.movie.castId),
      );
      setGenre(String(result.movie.genre));
      setLink(result.movie.link ?? '');
      setNote(result.movie.note ?? '');
      setIsAdult(result.movie.isAdult);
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
      !selectedMovie ||
      !window.confirm(`「${selectedMovie.name}」を削除しますか？`)
    ) {
      return;
    }

    setPending(true);
    setError('');
    try {
      const result = await deleteMovie(selectedMovie.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedMovie(null);
      setName('');
      setCastId('');
      setLink('');
      setNote('');
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : '動画の削除に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const castLabel = (id: number | null) => {
    if (id === null) return '未設定';
    return castNames.get(id) ?? `不明 (#${id})`;
  };

  const cancelForm = () => {
    setIsCreating(false);
    setIsEditing(false);
    setError('');
  };

  const isDetailOpen = isCreating || isEditing || selectedMovie !== null || detailLoading || Boolean(error);

  return (
    <div className={`grid grid-cols-1 gap-6 transition-[grid-template-columns] duration-300 ease-in-out ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">動画一覧</h2>
            <p className="mt-1 text-sm text-slate-500">
              {initialMovies.length} 件
            </p>
          </div>
          <button
            type="button"
            onClick={startCreate}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            登録
          </button>
        </div>

        {initialMovies.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">ID</th>
                  <th className="px-3 py-2 font-medium">動画名</th>
                  <th className="px-3 py-2 font-medium">出演者</th>
                  <th className="px-3 py-2 font-medium">ジャンル</th>
                  <th className="px-3 py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialMovies.map((movie) => (
                  <tr key={movie.id}>
                    <td className="px-3 py-3 text-slate-500">{movie.id}</td>
                    <td className="px-3 py-3 font-medium text-slate-800">
                      {movie.name}
                      {movie.isAdult && (
                        <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-700">
                          18+
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {castLabel(movie.castId)}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {genreLabels.get(movie.genre) ?? movie.genre}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={detailLoading}
                        onClick={() => selectMovie(movie)}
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
            動画はまだ登録されていません。
          </p>
        )}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[18rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {isCreating ? '動画登録' : isEditing ? '動画更新' : '詳細'}
          </h2>
          {selectedMovie && !isEditing && !isCreating && (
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

            <button type="button" onClick={() => { setSelectedMovie(null); setIsCreating(false); setIsEditing(false); setError(''); } } className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">閉じる</button></div>

        {isCreating || isEditing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <label className="block text-sm font-medium text-slate-700">
              動画名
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
              出演者
              <select
                value={castId}
                onChange={(event) => setCastId(event.target.value)}
                className={inputClass}
              >
                <option value="">未設定</option>
                {casts.map((cast) => (
                  <option key={cast.id} value={cast.id}>
                    {cast.name}
                  </option>
                ))}
                {selectedMovie?.castId !== null &&
                  selectedMovie?.castId !== undefined &&
                  !castNames.has(selectedMovie.castId) && (
                    <option value={selectedMovie.castId}>
                      不明 (#{selectedMovie.castId})
                    </option>
                  )}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              ジャンル
              <select
                required
                value={genre}
                onChange={(event) => setGenre(event.target.value)}
                className={inputClass}
              >
                <option value="" disabled>
                  選択してください
                </option>
                {genres.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              動画リンク
              <input
                maxLength={255}
                value={link}
                onChange={(event) => setLink(event.target.value)}
                placeholder="https://..."
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              メモ
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={3}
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
              成人向け (18+)
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={pending || genres.length === 0}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {pending ? '保存中...' : '保存'}
              </button>
              <button
                type="button"
                onClick={cancelForm}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                キャンセル
              </button>
            </div>
            {genres.length === 0 && (
              <p role="alert" className="text-sm text-red-700">
                ジャンル一覧を取得できないため、動画を保存できません。
              </p>
            )}
          </form>
        ) : selectedMovie ? (
          <dl className="space-y-4 text-sm">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
                {error}
              </p>
            )}
            <div>
              <dt className="text-slate-500">動画ID</dt>
              <dd className="mt-1 font-medium">{selectedMovie.id}</dd>
            </div>
            <div>
              <dt className="text-slate-500">動画名</dt>
              <dd className="mt-1 font-medium">{selectedMovie.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">出演者</dt>
              <dd className="mt-1">{castLabel(selectedMovie.castId)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">ジャンル / 成人向け</dt>
              <dd className="mt-1">
                {genreLabels.get(selectedMovie.genre) ?? selectedMovie.genre}
                {selectedMovie.isAdult ? ' / 18+' : ''}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">動画リンク</dt>
              <dd className="mt-1 break-all">
                {selectedMovie.link ? (
                  <a
                    href={selectedMovie.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {selectedMovie.link}
                  </a>
                ) : (
                  '未設定'
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">メモ</dt>
              <dd className="mt-1 whitespace-pre-wrap">
                {selectedMovie.note || '未設定'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">作成日時 / 作成者ID</dt>
              <dd className="mt-1">
                {new Date(selectedMovie.createdAt).toLocaleString('ja-JP')} /{' '}
                {selectedMovie.createdBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">最終更新日時 / 更新者ID</dt>
              <dd className="mt-1">
                {new Date(selectedMovie.updatedAt).toLocaleString('ja-JP')} /{' '}
                {selectedMovie.updatedBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">バージョン</dt>
              <dd className="mt-1">{selectedMovie.version}</dd>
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
                : '一覧から動画を選択してください。'}
            </p>
          </>
        )}
      </section>
      </div>
    </div>
  );
}
