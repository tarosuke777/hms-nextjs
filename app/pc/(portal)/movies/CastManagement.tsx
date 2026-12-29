'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createCast, deleteCast, getCast, updateCast } from './actions';

export interface CastData {
  id: number;
  name: string;
  link: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

interface CastManagementProps {
  initialCasts: CastData[];
}

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

export default function CastManagement({
  initialCasts,
}: CastManagementProps) {
  const router = useRouter();
  const [selectedCast, setSelectedCast] = useState<CastData | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const startCreate = () => {
    setSelectedCast(null);
    setIsCreating(true);
    setIsEditing(false);
    setName('');
    setLink('');
    setError('');
  };

  const selectCast = async (item: CastData) => {
    setSelectedCast(null);
    setIsCreating(false);
    setIsEditing(false);
    setError('');
    setDetailLoading(true);

    try {
      const result = await getCast(item.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedCast(result.cast);
      setName(result.cast.name);
      setLink(result.cast.link ?? '');
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : '出演者詳細の取得に失敗しました。',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const startEditing = () => {
    if (!selectedCast) return;
    setName(selectedCast.name);
    setLink(selectedCast.link ?? '');
    setIsEditing(true);
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');

    try {
      const result = isCreating
        ? await createCast({ name, link })
        : selectedCast
          ? await updateCast(selectedCast.id, {
              name,
              link,
              version: selectedCast.version,
            })
          : null;

      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }

      setSelectedCast(result.cast);
      setLink(result.cast.link ?? '');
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
      !selectedCast ||
      !window.confirm(`「${selectedCast.name}」を削除しますか？`)
    ) {
      return;
    }

    setPending(true);
    setError('');
    try {
      const result = await deleteCast(selectedCast.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedCast(null);
      setName('');
      setLink('');
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : '出演者の削除に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const cancelForm = () => {
    setIsCreating(false);
    setIsEditing(false);
    setError('');
  };

  const isDetailOpen = isCreating || isEditing || selectedCast !== null || detailLoading || Boolean(error);

  return (
    <div className={`grid grid-cols-1 gap-6 transition-[grid-template-columns] duration-300 ease-in-out ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">出演者一覧</h2>
            <p className="mt-1 text-sm text-slate-500">
              {initialCasts.length} 件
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

        {initialCasts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">ID</th>
                  <th className="px-3 py-2 font-medium">出演者名</th>
                  <th className="px-3 py-2 font-medium">リンク</th>
                  <th className="px-3 py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialCasts.map((cast) => (
                  <tr key={cast.id}>
                    <td className="px-3 py-3 text-slate-500">{cast.id}</td>
                    <td className="px-3 py-3 font-medium text-slate-800">
                      {cast.name}
                    </td>
                    <td className="max-w-48 truncate px-3 py-3 text-slate-600">
                      {cast.link || '未設定'}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={detailLoading}
                        onClick={() => selectCast(cast)}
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
            出演者はまだ登録されていません。
          </p>
        )}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[18rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {isCreating ? '出演者登録' : isEditing ? '出演者更新' : '詳細'}
          </h2>
          {selectedCast && !isEditing && !isCreating && (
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

            <button type="button" onClick={() => { setSelectedCast(null); setIsCreating(false); setIsEditing(false); setError(''); } } className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">閉じる</button></div>

        {isCreating || isEditing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <label className="block text-sm font-medium text-slate-700">
              出演者名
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
                onClick={cancelForm}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                キャンセル
              </button>
            </div>
          </form>
        ) : selectedCast ? (
          <dl className="space-y-4 text-sm">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
                {error}
              </p>
            )}
            <div>
              <dt className="text-slate-500">出演者ID</dt>
              <dd className="mt-1 font-medium">{selectedCast.id}</dd>
            </div>
            <div>
              <dt className="text-slate-500">出演者名</dt>
              <dd className="mt-1 font-medium">{selectedCast.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">リンク</dt>
              <dd className="mt-1 break-all">
                {selectedCast.link ? (
                  <a
                    href={selectedCast.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {selectedCast.link}
                  </a>
                ) : (
                  '未設定'
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">作成日時 / 作成者ID</dt>
              <dd className="mt-1">
                {new Date(selectedCast.createdAt).toLocaleString('ja-JP')} /{' '}
                {selectedCast.createdBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">最終更新日時 / 更新者ID</dt>
              <dd className="mt-1">
                {new Date(selectedCast.updatedAt).toLocaleString('ja-JP')} /{' '}
                {selectedCast.updatedBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">バージョン</dt>
              <dd className="mt-1">{selectedCast.version}</dd>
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
                : '一覧から出演者を選択してください。'}
            </p>
          </>
        )}
      </section>
      </div>
    </div>
  );
}
