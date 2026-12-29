'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  createServiceLink,
  deleteServiceLink,
  getServiceLink,
  updateServiceLink,
} from './actions';

export interface ServiceLinkData {
  id: number;
  title: string;
  description: string | null;
  url: string;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

interface ServiceLinkManagementProps {
  initialServiceLinks: ServiceLinkData[];
}

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

export default function ServiceLinkManagement({
  initialServiceLinks,
}: ServiceLinkManagementProps) {
  const router = useRouter();
  const [selectedServiceLink, setSelectedServiceLink] =
    useState<ServiceLinkData | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const resetForm = (serviceLink?: ServiceLinkData) => {
    setTitle(serviceLink?.title ?? '');
    setUrl(serviceLink?.url ?? '');
    setDescription(serviceLink?.description ?? '');
  };

  const startCreate = () => {
    setSelectedServiceLink(null);
    setIsCreating(true);
    setIsEditing(false);
    resetForm();
    setError('');
  };

  const selectServiceLink = async (serviceLink: ServiceLinkData) => {
    setSelectedServiceLink(null);
    setIsCreating(false);
    setIsEditing(false);
    setError('');
    setDetailLoading(true);
    try {
      const result = await getServiceLink(serviceLink.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedServiceLink(result.serviceLink);
      resetForm(result.serviceLink);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'サービスリンク詳細の取得に失敗しました。',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const startEditing = () => {
    if (!selectedServiceLink) return;
    resetForm(selectedServiceLink);
    setIsEditing(true);
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const result = isCreating
        ? await createServiceLink({ title, url, description })
        : selectedServiceLink
          ? await updateServiceLink(selectedServiceLink.id, {
              title,
              url,
              description,
              version: selectedServiceLink.version,
            })
          : null;
      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedServiceLink(result.serviceLink);
      resetForm(result.serviceLink);
      setIsCreating(false);
      setIsEditing(false);
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : '通信に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const handleDelete = async () => {
    if (
      !selectedServiceLink ||
      !window.confirm(`「${selectedServiceLink.title}」を削除しますか？`)
    ) {
      return;
    }
    setPending(true);
    setError('');
    try {
      const result = await deleteServiceLink(selectedServiceLink.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedServiceLink(null);
      resetForm();
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'サービスリンクの削除に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const isDetailOpen = isCreating || isEditing || selectedServiceLink !== null || detailLoading || Boolean(error);

  return (
    <div className={`grid grid-cols-1 gap-6 transition-[grid-template-columns] duration-300 ease-in-out ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">サービスリンク一覧</h2>
            <p className="mt-1 text-sm text-slate-500">{initialServiceLinks.length} 件</p>
          </div>
          <button
            type="button"
            onClick={startCreate}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            登録
          </button>
        </div>
        {initialServiceLinks.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">ID</th>
                  <th className="px-3 py-2 font-medium">タイトル</th>
                  <th className="px-3 py-2 font-medium">URL</th>
                  <th className="px-3 py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialServiceLinks.map((serviceLink) => (
                  <tr key={serviceLink.id}>
                    <td className="px-3 py-3 text-slate-500">{serviceLink.id}</td>
                    <td className="px-3 py-3 font-medium text-slate-800">
                      {serviceLink.title}
                    </td>
                    <td className="max-w-56 truncate px-3 py-3 text-slate-600">
                      <a
                        href={serviceLink.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {serviceLink.url}
                      </a>
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={detailLoading}
                        onClick={() => selectServiceLink(serviceLink)}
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
            サービスリンクはまだ登録されていません。
          </p>
        )}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[18rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {isCreating ? 'サービスリンク登録' : isEditing ? 'サービスリンク更新' : 'サービスリンク詳細'}
          </h2>
          {selectedServiceLink && !isEditing && !isCreating && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={startEditing}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >編集</button>
              <button
                type="button"
                disabled={pending}
                onClick={handleDelete}
                className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
              >削除</button>
            </div>
          )}

            <button type="button" onClick={() => { setSelectedServiceLink(null); setIsCreating(false); setIsEditing(false); setError(''); } } className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">閉じる</button></div>
        {isCreating || isEditing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <label className="block text-sm font-medium text-slate-700">
              タイトル
              <input required minLength={1} maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              URL
              <input required type="url" minLength={1} maxLength={512} value={url} onChange={(event) => setUrl(event.target.value)} className={inputClass} />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              説明
              <textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className={inputClass} />
            </label>
            <div className="flex gap-2 pt-2">
              <button type="submit" disabled={pending} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                {pending ? '保存中...' : '保存'}
              </button>
              <button type="button" onClick={() => { setIsCreating(false); setIsEditing(false); setError(''); }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                キャンセル
              </button>
            </div>
          </form>
        ) : selectedServiceLink ? (
          <dl className="space-y-4 text-sm">
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
            <div><dt className="text-slate-500">サービスリンクID</dt><dd className="mt-1 font-medium">{selectedServiceLink.id}</dd></div>
            <div><dt className="text-slate-500">タイトル</dt><dd className="mt-1 font-medium">{selectedServiceLink.title}</dd></div>
            <div><dt className="text-slate-500">URL</dt><dd className="mt-1 break-all"><a href={selectedServiceLink.url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">{selectedServiceLink.url}</a></dd></div>
            <div><dt className="text-slate-500">説明</dt><dd className="mt-1 whitespace-pre-wrap">{selectedServiceLink.description || '未設定'}</dd></div>
            <div><dt className="text-slate-500">作成日時 / 作成者ID</dt><dd className="mt-1">{new Date(selectedServiceLink.createdAt).toLocaleString('ja-JP')} / {selectedServiceLink.createdBy}</dd></div>
            <div><dt className="text-slate-500">最終更新日時 / 更新者ID</dt><dd className="mt-1">{new Date(selectedServiceLink.updatedAt).toLocaleString('ja-JP')} / {selectedServiceLink.updatedBy}</dd></div>
            <div><dt className="text-slate-500">バージョン</dt><dd className="mt-1">{selectedServiceLink.version}</dd></div>
          </dl>
        ) : (
          <>
            {error && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
              {detailLoading ? 'サービスリンク詳細を読み込み中...' : '一覧からサービスリンクを選択してください。'}
            </p>
          </>
        )}
      </section>
      </div>
    </div>
  );
}
