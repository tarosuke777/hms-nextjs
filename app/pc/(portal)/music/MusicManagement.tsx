'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createMusic, deleteMusic, getMusic, updateMusic } from './actions';

export interface ArtistOption {
  id: number;
  name: string;
}

export interface MusicData {
  id: number;
  name: string;
  artistId: number | null;
  link: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

interface MusicManagementProps {
  initialMusic: MusicData[];
  artists: ArtistOption[];
  initialArtistFilter: string;
}

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

export default function MusicManagement({
  initialMusic,
  artists,
  initialArtistFilter,
}: MusicManagementProps) {
  const router = useRouter();
  const [selectedMusic, setSelectedMusic] = useState<MusicData | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [artistId, setArtistId] = useState('');
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [artistFilter, setArtistFilter] = useState(initialArtistFilter);
  const artistNames = new Map(artists.map((artist) => [artist.id, artist.name]));

  const startCreate = () => {
    setSelectedMusic(null);
    setIsCreating(true);
    setIsEditing(false);
    setName('');
    setArtistId('');
    setLink('');
    setError('');
  };

  const selectMusic = async (item: MusicData) => {
    setSelectedMusic(null);
    setIsCreating(false);
    setIsEditing(false);
    setError('');
    setDetailLoading(true);

    try {
      const result = await getMusic(item.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedMusic(result.music);
      setName(result.music.name);
      setArtistId(result.music.artistId === null ? '' : String(result.music.artistId));
      setLink(result.music.link ?? '');
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : '音楽詳細の取得に失敗しました。',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const startEditing = () => {
    if (!selectedMusic) return;
    setName(selectedMusic.name);
    setArtistId(
      selectedMusic.artistId === null ? '' : String(selectedMusic.artistId),
    );
    setLink(selectedMusic.link ?? '');
    setIsEditing(true);
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');

    const parsedArtistId = artistId === '' ? undefined : Number(artistId);
    const input = {
      name,
      ...(parsedArtistId === undefined ? {} : { artistId: parsedArtistId }),
      link,
    };

    try {
      const result = isCreating
        ? await createMusic(input)
        : selectedMusic
          ? await updateMusic(selectedMusic.id, {
              ...input,
              version: selectedMusic.version,
            })
          : null;

      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }

      setSelectedMusic(result.music);
      setArtistId(
        result.music.artistId === null ? '' : String(result.music.artistId),
      );
      setLink(result.music.link ?? '');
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
      !selectedMusic ||
      !window.confirm(`「${selectedMusic.name}」を削除しますか？`)
    ) {
      return;
    }

    setPending(true);
    setError('');
    try {
      const result = await deleteMusic(selectedMusic.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedMusic(null);
      setName('');
      setArtistId('');
      setLink('');
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : '音楽の削除に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const artistLabel = (id: number | null) => {
    if (id === null) return '未設定';
    return artistNames.get(id) ?? `不明 (#${id})`;
  };

  const handleArtistFilterChange = (value: string) => {
    setArtistFilter(value);
    setSelectedMusic(null);
    setError('');
    router.replace(
      value ? `/pc/music?artistId=${encodeURIComponent(value)}` : '/pc/music',
      { scroll: false },
    );
  };

  const isDetailOpen = isCreating || isEditing || selectedMusic !== null || detailLoading || Boolean(error);

  return (
    <div className={`grid grid-cols-1 gap-6 transition-[grid-template-columns] duration-300 ease-in-out ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">音楽一覧</h2>
            <p className="mt-1 text-sm text-slate-500">{initialMusic.length} 件</p>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-slate-700">
              アーティスト
              <select
                value={artistFilter}
                disabled={isCreating || isEditing}
                onChange={(event) =>
                  handleArtistFilterChange(event.target.value)
                }
                className="ml-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
              >
                <option value="">すべて</option>
                {artists.map((artist) => (
                  <option key={artist.id} value={artist.id}>
                    {artist.name}
                  </option>
                ))}
                {artistFilter &&
                  !artistNames.has(Number(artistFilter)) && (
                    <option value={artistFilter}>
                      不明 (#{artistFilter})
                    </option>
                  )}
              </select>
            </label>
            <button
              type="button"
              onClick={startCreate}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              登録
            </button>
          </div>
        </div>

        {initialMusic.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">ID</th>
                  <th className="px-3 py-2 font-medium">曲名</th>
                  <th className="px-3 py-2 font-medium">アーティスト</th>
                  <th className="px-3 py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialMusic.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-3 text-slate-500">{item.id}</td>
                    <td className="px-3 py-3 font-medium text-slate-800">
                      {item.name}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {artistLabel(item.artistId)}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={detailLoading}
                        onClick={() => selectMusic(item)}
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
            音楽はまだ登録されていません。
          </p>
        )}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[18rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {isCreating ? '音楽登録' : isEditing ? '音楽更新' : '詳細'}
          </h2>
          {selectedMusic && !isEditing && !isCreating && (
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

            <button type="button" onClick={() => { setSelectedMusic(null); setIsCreating(false); setIsEditing(false); setError(''); } } className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">閉じる</button></div>

        {isCreating || isEditing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <label className="block text-sm font-medium text-slate-700">
              曲名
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
              アーティスト
              <select
                value={artistId}
                onChange={(event) => setArtistId(event.target.value)}
                className={inputClass}
              >
                <option value="">未設定</option>
                {artists.map((artist) => (
                  <option key={artist.id} value={artist.id}>
                    {artist.name}
                  </option>
                ))}
                {selectedMusic?.artistId !== null &&
                  selectedMusic?.artistId !== undefined &&
                  !artistNames.has(selectedMusic.artistId) && (
                    <option value={selectedMusic.artistId}>
                      不明 (#{selectedMusic.artistId})
                    </option>
                  )}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              リンク
              <input
                maxLength={255}
                value={link}
                onChange={(event) => setLink(event.target.value)}
                placeholder="https://..."
                className={inputClass}
              />
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={pending}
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
        ) : selectedMusic ? (
          <dl className="space-y-4 text-sm">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
                {error}
              </p>
            )}
            <div>
              <dt className="text-slate-500">音楽ID</dt>
              <dd className="mt-1 font-medium">{selectedMusic.id}</dd>
            </div>
            <div>
              <dt className="text-slate-500">曲名</dt>
              <dd className="mt-1 font-medium">{selectedMusic.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">アーティスト</dt>
              <dd className="mt-1">{artistLabel(selectedMusic.artistId)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">リンク</dt>
              <dd className="mt-1 break-all">{selectedMusic.link || '未設定'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">作成日時 / 作成者ID</dt>
              <dd className="mt-1">
                {new Date(selectedMusic.createdAt).toLocaleString('ja-JP')} /{' '}
                {selectedMusic.createdBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">最終更新日時 / 更新者ID</dt>
              <dd className="mt-1">
                {new Date(selectedMusic.updatedAt).toLocaleString('ja-JP')} /{' '}
                {selectedMusic.updatedBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">バージョン</dt>
              <dd className="mt-1">{selectedMusic.version}</dd>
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
                : '一覧から音楽を選択してください。'}
            </p>
          </>
        )}
      </section>
      </div>
    </div>
  );
}
