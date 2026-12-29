'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  createActivityLog,
  deleteActivityLog,
  getActivityLog,
  getGameVideoPreview,
  updateActivityLog,
} from './actions';
import type { GameVideoPreviewData } from './actions';

export interface ActivityLogData {
  id: number;
  activityDate: string;
  targetType: string;
  targetLabel: string;
  targetId: number;
  memo: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

export interface ActivityLogTargetType {
  code: 'BOOK' | 'VIDEO' | 'GAME_VIDEO';
  label: string;
}

export interface TargetOption {
  id: number;
  name: string;
}

interface ActivityLogManagementProps {
  initialLogs: ActivityLogData[];
  targetTypes: ActivityLogTargetType[];
  books: TargetOption[];
  movies: TargetOption[];
  gameVideos: Record<string, string>;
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

export default function ActivityLogManagement({
  initialLogs,
  targetTypes,
  books,
  movies,
  gameVideos,
}: ActivityLogManagementProps) {
  const router = useRouter();
  const [selectedLog, setSelectedLog] = useState<ActivityLogData | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activityDate, setActivityDate] = useState('');
  const [targetType, setTargetType] = useState('');
  const [targetId, setTargetId] = useState('');
  const [memo, setMemo] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [previewVideo, setPreviewVideo] =
    useState<GameVideoPreviewData | null>(null);
  const [previewError, setPreviewError] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const previewRequestId = useRef(0);

  const targetOptions =
    targetType === 'BOOK'
      ? books.map(({ id, name }) => ({ id, label: name }))
      : targetType === 'VIDEO'
        ? movies.map(({ id, name }) => ({ id, label: name }))
        : targetType === 'GAME_VIDEO'
          ? Object.entries(gameVideos)
              .map(([id, name]) => ({ id: Number(id), label: name }))
              .filter(({ id }) => Number.isSafeInteger(id) && id > 0)
              .sort((a, b) => a.label.localeCompare(b.label, 'ja'))
          : [];

  const targetTitle = (log: ActivityLogData) => {
    const option =
      log.targetType === 'BOOK'
        ? books.find(({ id }) => id === log.targetId)
        : log.targetType === 'VIDEO'
          ? movies.find(({ id }) => id === log.targetId)
          : undefined;
    if (option) return option.name;
    if (log.targetType === 'GAME_VIDEO') {
      return gameVideos[String(log.targetId)] ?? `#${log.targetId}`;
    }
    return `#${log.targetId}`;
  };

  const clearPreview = () => {
    previewRequestId.current += 1;
    setPreviewVideo(null);
    setPreviewError('');
    setPreviewLoading(false);
  };

  const loadGameVideoPreview = async (id: number) => {
    if (!Number.isSafeInteger(id) || id < 1) {
      clearPreview();
      return;
    }

    const requestId = ++previewRequestId.current;
    setPreviewVideo(null);
    setPreviewError('');
    setPreviewLoading(true);

    try {
      const result = await getGameVideoPreview(id);
      if (previewRequestId.current !== requestId) return;
      if ('error' in result) {
        setPreviewError(result.error);
      } else {
        setPreviewVideo(result.gameVideo);
      }
    } catch (requestError) {
      if (previewRequestId.current !== requestId) return;
      setPreviewError(
        requestError instanceof Error
          ? requestError.message
          : 'ゲーム動画の取得に失敗しました。',
      );
    } finally {
      if (previewRequestId.current === requestId) {
        setPreviewLoading(false);
      }
    }
  };

  const setForm = (log: ActivityLogData) => {
    setActivityDate(log.activityDate.slice(0, 10));
    setTargetType(log.targetType);
    setTargetId(String(log.targetId));
    setMemo(log.memo ?? '');
    if (log.targetType === 'GAME_VIDEO') {
      void loadGameVideoPreview(log.targetId);
    } else {
      clearPreview();
    }
  };

  const resetForm = () => {
    setActivityDate(localDateString());
    const initialTargetType = targetTypes[0]?.code ?? '';
    setTargetType(initialTargetType);
    setTargetId('');
    setMemo('');
    clearPreview();
  };

  const startCreate = () => {
    setSelectedLog(null);
    setIsCreating(true);
    setIsEditing(false);
    resetForm();
    setError('');
  };

  const selectLog = async (item: ActivityLogData) => {
    setSelectedLog(null);
    setIsCreating(false);
    setIsEditing(false);
    setError('');
    setDetailLoading(true);

    try {
      const result = await getActivityLog(item.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedLog(result.activityLog);
      setForm(result.activityLog);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : '活動ログ詳細の取得に失敗しました。',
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
      activityDate,
      targetType,
      targetId: Number(targetId),
      memo,
    };

    try {
      const result = isCreating
        ? await createActivityLog(input)
        : selectedLog
          ? await updateActivityLog(selectedLog.id, {
              ...input,
              version: selectedLog.version,
            })
          : null;

      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }

      setSelectedLog(result.activityLog);
      setForm(result.activityLog);
      setIsCreating(false);
      setIsEditing(false);
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : '活動ログの保存に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const handleDelete = async () => {
    if (
      !selectedLog ||
      !window.confirm(`${selectedLog.activityDate} の活動ログを削除しますか？`)
    ) {
      return;
    }

    setPending(true);
    setError('');
    try {
      const result = await deleteActivityLog(selectedLog.id);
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
          : '活動ログの削除に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const isDetailOpen = isCreating || isEditing || selectedLog !== null || detailLoading || Boolean(error);

  return (
    <div className={`grid gap-6 transition-[grid-template-columns] duration-300 ease-in-out grid-cols-1 ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">活動ログ一覧</h2>
            <p className="mt-1 text-sm text-slate-500">{initialLogs.length} 件</p>
          </div>
          <button
            type="button"
            disabled={detailLoading || targetTypes.length === 0}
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
                  <th className="px-3 py-2 font-medium">活動日</th>
                  <th className="px-3 py-2 font-medium">対象種別</th>
                  <th className="px-3 py-2 font-medium">対象</th>
                  <th className="px-3 py-2 font-medium">メモ</th>
                  <th className="px-3 py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {log.activityDate}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {log.targetLabel}
                    </td>
                    <td className="min-w-40 px-3 py-3 font-medium text-slate-800">
                      {targetTitle(log)}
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
            活動ログはまだ登録されていません。
          </p>
        )}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[20rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            {isCreating ? '活動ログ登録' : isEditing ? '活動ログ更新' : '詳細'}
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
              活動日
              <input
                type="date"
                required
                value={activityDate}
                onChange={(event) => setActivityDate(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              対象種別
              <select
                required
                value={targetType}
                onChange={(event) => {
                  setTargetType(event.target.value);
                  setTargetId('');
                  clearPreview();
                }}
                className={inputClass}
              >
                {targetTypes.map((type) => (
                  <option key={type.code} value={type.code}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              対象
              <select
                required
                value={targetId}
                onChange={(event) => {
                  const value = event.target.value;
                  setTargetId(value);
                  if (targetType === 'GAME_VIDEO' && value) {
                    void loadGameVideoPreview(Number(value));
                  } else {
                    clearPreview();
                  }
                }}
                className={inputClass}
              >
                <option value="">対象を選択してください</option>
                {targetOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label} (#{option.id})
                  </option>
                ))}
              </select>
            </label>
            {targetOptions.length === 0 && (
              <p className="mt-1 text-xs text-amber-700">
                この種別で選択できる対象がありません。
              </p>
            )}
            {targetType === 'GAME_VIDEO' && targetId && (
              <div className="overflow-hidden rounded-lg border border-slate-200">
                {previewLoading ? (
                  <p className="p-3 text-sm text-slate-500">
                    ゲーム動画を読み込み中...
                  </p>
                ) : previewError ? (
                  <p role="alert" className="p-3 text-sm text-red-700">
                    プレビューを読み込めませんでした: {previewError}
                  </p>
                ) : previewVideo ? (
                  <>
                    <div className="p-3">
                      <p className="text-xs font-medium text-blue-600">
                        {previewVideo.title}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {previewVideo.name || previewVideo.fileName}
                      </p>
                      <p className="mt-1 break-all text-xs text-slate-500">
                        {previewVideo.fileName}
                      </p>
                    </div>
                    <video
                      controls
                      playsInline
                      preload="metadata"
                      className="block aspect-video w-full bg-black object-contain"
                      aria-label={`${previewVideo.title} ${previewVideo.name ?? previewVideo.fileName}`}
                    >
                      <source
                        src={`/media/videos/${encodeURIComponent(previewVideo.fileName)}`}
                        type="video/mp4"
                      />
                      このブラウザーは動画再生に対応していません。
                    </video>
                  </>
                ) : null}
              </div>
            )}
            <label className="block text-sm font-medium text-slate-700">
              メモ
              <textarea
                value={memo}
                onChange={(event) => setMemo(event.target.value)}
                maxLength={2000}
                rows={5}
                className={inputClass}
              />
              <span className="mt-1 block text-right text-xs text-slate-500">
                {memo.length} / 2000
              </span>
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={pending || targetOptions.length === 0}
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
              <dt className="text-slate-500">活動日</dt>
              <dd className="mt-1">{selectedLog.activityDate}</dd>
            </div>
            <div>
              <dt className="text-slate-500">対象</dt>
              <dd className="mt-1">
                {selectedLog.targetLabel} / {targetTitle(selectedLog)}
              </dd>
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
                : '一覧から活動ログを選択してください。'}
            </p>
          </>
        )}
      </section>
      </div>
    </div>
  );
}
