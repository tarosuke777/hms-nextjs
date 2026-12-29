'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  createTrainingMenu,
  deleteTrainingMenu,
  getTrainingMenu,
  updateTrainingMenu,
} from './actions';
import type { TargetAreaData } from './TrainingRecordManagement';

export interface TrainingMenuData {
  id: number;
  name: string;
  targetAreaId: number | null;
  link: string | null;
  maxWeight: number | null;
  maxReps: number | null;
  maxSets: number | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

interface TrainingMenuManagementProps {
  initialMenus: TrainingMenuData[];
  targetAreas: TargetAreaData[];
}

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

function optionalInteger(value: string) {
  return value.trim() === '' ? undefined : Number(value);
}

export default function TrainingMenuManagement({
  initialMenus,
  targetAreas,
}: TrainingMenuManagementProps) {
  const router = useRouter();
  const [selectedMenu, setSelectedMenu] = useState<TrainingMenuData | null>(
    null,
  );
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [targetAreaId, setTargetAreaId] = useState('');
  const [link, setLink] = useState('');
  const [maxWeight, setMaxWeight] = useState('');
  const [maxReps, setMaxReps] = useState('');
  const [maxSets, setMaxSets] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const areaLabels = new Map(
    targetAreas.map((area) => [area.id, area.label]),
  );

  const setForm = (menu: TrainingMenuData) => {
    setName(menu.name);
    setTargetAreaId(
      menu.targetAreaId === null ? '' : String(menu.targetAreaId),
    );
    setLink(menu.link ?? '');
    setMaxWeight(menu.maxWeight === null ? '' : String(menu.maxWeight));
    setMaxReps(menu.maxReps === null ? '' : String(menu.maxReps));
    setMaxSets(menu.maxSets === null ? '' : String(menu.maxSets));
  };

  const resetForm = () => {
    setName('');
    setTargetAreaId('');
    setLink('');
    setMaxWeight('');
    setMaxReps('');
    setMaxSets('');
  };

  const startCreate = () => {
    setSelectedMenu(null);
    setIsCreating(true);
    setIsEditing(false);
    resetForm();
    setError('');
  };

  const selectMenu = async (menu: TrainingMenuData) => {
    setSelectedMenu(null);
    setIsCreating(false);
    setIsEditing(false);
    setError('');
    setDetailLoading(true);

    try {
      const result = await getTrainingMenu(menu.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedMenu(result.trainingMenu);
      setForm(result.trainingMenu);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'トレーニングメニュー詳細の取得に失敗しました。',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const startEditing = () => {
    if (!selectedMenu) return;
    setForm(selectedMenu);
    setIsEditing(true);
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');

    const input = {
      name,
      ...(targetAreaId ? { targetAreaId: Number(targetAreaId) } : {}),
      link,
      maxWeight: optionalInteger(maxWeight),
      maxReps: optionalInteger(maxReps),
      maxSets: optionalInteger(maxSets),
    };

    try {
      const result = isCreating
        ? await createTrainingMenu(input)
        : selectedMenu
          ? await updateTrainingMenu(selectedMenu.id, {
              ...input,
              version: selectedMenu.version,
            })
          : null;

      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }

      setSelectedMenu(result.trainingMenu);
      setForm(result.trainingMenu);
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
      !selectedMenu ||
      !window.confirm(`「${selectedMenu.name}」を削除しますか？`)
    ) {
      return;
    }

    setPending(true);
    setError('');
    try {
      const result = await deleteTrainingMenu(selectedMenu.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedMenu(null);
      resetForm();
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'トレーニングメニューの削除に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const areaLabel = (id: number | null) => {
    if (id === null) return '未設定';
    return areaLabels.get(id) ?? `不明 (#${id})`;
  };

  const isDetailOpen = isCreating || isEditing || selectedMenu !== null || detailLoading || Boolean(error);

  return (
    <div className={`grid grid-cols-1 gap-6 transition-[grid-template-columns] duration-300 ease-in-out ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">トレーニングメニュー一覧</h2>
            <p className="mt-1 text-sm text-slate-500">
              {initialMenus.length} 件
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

        {initialMenus.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">ID</th>
                  <th className="px-3 py-2 font-medium">メニュー名</th>
                  <th className="px-3 py-2 font-medium">対象部位</th>
                  <th className="px-3 py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialMenus.map((menu) => (
                  <tr key={menu.id}>
                    <td className="px-3 py-3 text-slate-500">{menu.id}</td>
                    <td className="px-3 py-3 font-medium text-slate-800">
                      {menu.name}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {areaLabel(menu.targetAreaId)}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={detailLoading}
                        onClick={() => selectMenu(menu)}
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
            トレーニングメニューはまだ登録されていません。
          </p>
        )}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[18rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {isCreating ? 'メニュー登録' : isEditing ? 'メニュー更新' : '詳細'}
          </h2>
          {selectedMenu && !isEditing && !isCreating && (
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

            <button type="button" onClick={() => { setSelectedMenu(null); setIsCreating(false); setIsEditing(false); setError(''); } } className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">閉じる</button></div>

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
              メニュー名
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
              対象部位
              <select
                value={targetAreaId}
                onChange={(event) => setTargetAreaId(event.target.value)}
                className={inputClass}
              >
                <option value="">未設定</option>
                {targetAreas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              参考URL
              <input
                maxLength={255}
                value={link}
                onChange={(event) => setLink(event.target.value)}
                className={inputClass}
              />
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="block text-sm font-medium text-slate-700">
                最大重量
                <input
                  type="number"
                  step="1"
                  value={maxWeight}
                  onChange={(event) => setMaxWeight(event.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                最大回数
                <input
                  type="number"
                  step="1"
                  value={maxReps}
                  onChange={(event) => setMaxReps(event.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                最大セット
                <input
                  type="number"
                  step="1"
                  value={maxSets}
                  onChange={(event) => setMaxSets(event.target.value)}
                  className={inputClass}
                />
              </label>
            </div>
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
        ) : selectedMenu ? (
          <dl className="space-y-4 text-sm">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
                {error}
              </p>
            )}
            <div>
              <dt className="text-slate-500">メニューID</dt>
              <dd className="mt-1 font-medium">{selectedMenu.id}</dd>
            </div>
            <div>
              <dt className="text-slate-500">メニュー名</dt>
              <dd className="mt-1 font-medium">{selectedMenu.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">対象部位</dt>
              <dd className="mt-1">
                {areaLabel(selectedMenu.targetAreaId)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">参考URL</dt>
              <dd className="mt-1 break-all">
                {selectedMenu.link ? (
                  <a
                    href={selectedMenu.link}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {selectedMenu.link}
                  </a>
                ) : (
                  '未設定'
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">最大重量 / 回数 / セット</dt>
              <dd className="mt-1">
                {selectedMenu.maxWeight ?? '—'} / {selectedMenu.maxReps ?? '—'}{' '}
                / {selectedMenu.maxSets ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">作成日時 / 作成者ID</dt>
              <dd className="mt-1">
                {new Date(selectedMenu.createdAt).toLocaleString('ja-JP')} /{' '}
                {selectedMenu.createdBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">最終更新日時 / 更新者ID</dt>
              <dd className="mt-1">
                {new Date(selectedMenu.updatedAt).toLocaleString('ja-JP')} /{' '}
                {selectedMenu.updatedBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">バージョン</dt>
              <dd className="mt-1">{selectedMenu.version}</dd>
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
                : '一覧からメニューを選択してください。'}
            </p>
          </>
        )}
      </section>
      </div>
    </div>
  );
}
