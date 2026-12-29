'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  createTraining,
  deleteTraining,
  getTraining,
  updateTraining,
} from './actions';
import type { TrainingMenuData } from './TrainingMenuManagement';

export interface TargetAreaData {
  id: number;
  label: string;
}

export interface TrainingData {
  trainingId: number;
  trainingDate: string;
  trainingMenuId: number | null;
  trainingAreaId: number | null;
  weight: number | null;
  reps: number | null;
  sets: number | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

interface TrainingRecordManagementProps {
  initialTrainings: TrainingData[];
  trainingMenus: TrainingMenuData[];
  targetAreas: TargetAreaData[];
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

function optionalInteger(value: string) {
  return value.trim() === '' ? undefined : Number(value);
}

export default function TrainingRecordManagement({
  initialTrainings,
  trainingMenus,
  targetAreas,
}: TrainingRecordManagementProps) {
  const router = useRouter();
  const [selectedTraining, setSelectedTraining] =
    useState<TrainingData | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [trainingDate, setTrainingDate] = useState('');
  const [trainingMenuId, setTrainingMenuId] = useState('');
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [sets, setSets] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const menuNames = new Map(
    trainingMenus.map((menu) => [menu.id, menu.name]),
  );
  const areaLabels = new Map(
    targetAreas.map((area) => [area.id, area.label]),
  );

  const setForm = (training: TrainingData) => {
    setTrainingDate(training.trainingDate.slice(0, 10));
    setTrainingMenuId(
      training.trainingMenuId === null
        ? ''
        : String(training.trainingMenuId),
    );
    setWeight(training.weight === null ? '' : String(training.weight));
    setReps(training.reps === null ? '' : String(training.reps));
    setSets(training.sets === null ? '' : String(training.sets));
  };

  const resetForm = () => {
    setTrainingDate(localDateString());
    setTrainingMenuId('');
    setWeight('');
    setReps('');
    setSets('');
  };

  const startCreate = () => {
    setSelectedTraining(null);
    setIsCreating(true);
    setIsEditing(false);
    resetForm();
    setError('');
  };

  const selectTraining = async (item: TrainingData) => {
    setSelectedTraining(null);
    setIsCreating(false);
    setIsEditing(false);
    setError('');
    setDetailLoading(true);

    try {
      const result = await getTraining(item.trainingId);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedTraining(result.training);
      setForm(result.training);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'トレーニング詳細の取得に失敗しました。',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const startEditing = () => {
    if (!selectedTraining) return;
    setForm(selectedTraining);
    setIsEditing(true);
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');

    const input = {
      trainingDate,
      ...(trainingMenuId
        ? { trainingMenuId: Number(trainingMenuId) }
        : {}),
      weight: optionalInteger(weight),
      reps: optionalInteger(reps),
      sets: optionalInteger(sets),
    };

    try {
      const result = isCreating
        ? await createTraining(input)
        : selectedTraining
          ? await updateTraining(selectedTraining.trainingId, {
              ...input,
              version: selectedTraining.version,
            })
          : null;

      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }

      setSelectedTraining(result.training);
      setForm(result.training);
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
      !selectedTraining ||
      !window.confirm(
        `${selectedTraining.trainingDate} のトレーニングを削除しますか？`,
      )
    ) {
      return;
    }

    setPending(true);
    setError('');
    try {
      const result = await deleteTraining(selectedTraining.trainingId);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedTraining(null);
      resetForm();
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'トレーニングの削除に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const menuLabel = (id: number | null) => {
    if (id === null) return '未設定';
    return menuNames.get(id) ?? `不明 (#${id})`;
  };

  const areaLabel = (id: number | null) => {
    if (id === null) return '未設定';
    return areaLabels.get(id) ?? `不明 (#${id})`;
  };

  const isDetailOpen = isCreating || isEditing || selectedTraining !== null || detailLoading || Boolean(error);

  return (
    <div className={`grid grid-cols-1 gap-6 transition-[grid-template-columns] duration-300 ease-in-out ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">トレーニング実績一覧</h2>
            <p className="mt-1 text-sm text-slate-500">
              {initialTrainings.length} 件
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

        {initialTrainings.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">日付</th>
                  <th className="px-3 py-2 font-medium">メニュー</th>
                  <th className="px-3 py-2 font-medium">重量</th>
                  <th className="px-3 py-2 font-medium">回数</th>
                  <th className="px-3 py-2 font-medium">セット</th>
                  <th className="px-3 py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialTrainings.map((training) => (
                  <tr key={training.trainingId}>
                    <td className="px-3 py-3 text-slate-600">
                      {training.trainingDate}
                    </td>
                    <td className="px-3 py-3 font-medium text-slate-800">
                      {menuLabel(training.trainingMenuId)}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {training.weight ?? '—'}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {training.reps ?? '—'}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {training.sets ?? '—'}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={detailLoading}
                        onClick={() => selectTraining(training)}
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
            トレーニング実績はまだ登録されていません。
          </p>
        )}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[18rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {isCreating ? '実績登録' : isEditing ? '実績更新' : '詳細'}
          </h2>
          {selectedTraining && !isEditing && !isCreating && (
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

            <button type="button" onClick={() => { setSelectedTraining(null); setIsCreating(false); setIsEditing(false); setError(''); } } className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">閉じる</button></div>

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
              トレーニング日
              <input
                type="date"
                required
                value={trainingDate}
                onChange={(event) => setTrainingDate(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              トレーニングメニュー
              <select
                value={trainingMenuId}
                onChange={(event) => setTrainingMenuId(event.target.value)}
                className={inputClass}
              >
                <option value="">未設定</option>
                {trainingMenus.map((menu) => (
                  <option key={menu.id} value={menu.id}>
                    {menu.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="block text-sm font-medium text-slate-700">
                重量
                <input
                  type="number"
                  step="1"
                  value={weight}
                  onChange={(event) => setWeight(event.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                回数
                <input
                  type="number"
                  step="1"
                  value={reps}
                  onChange={(event) => setReps(event.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                セット
                <input
                  type="number"
                  step="1"
                  value={sets}
                  onChange={(event) => setSets(event.target.value)}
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
        ) : selectedTraining ? (
          <dl className="space-y-4 text-sm">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
                {error}
              </p>
            )}
            <div>
              <dt className="text-slate-500">トレーニングID</dt>
              <dd className="mt-1 font-medium">
                {selectedTraining.trainingId}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">トレーニング日</dt>
              <dd className="mt-1">{selectedTraining.trainingDate}</dd>
            </div>
            <div>
              <dt className="text-slate-500">メニュー</dt>
              <dd className="mt-1">
                {menuLabel(selectedTraining.trainingMenuId)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">対象部位</dt>
              <dd className="mt-1">
                {areaLabel(selectedTraining.trainingAreaId)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">重量 / 回数 / セット</dt>
              <dd className="mt-1">
                {selectedTraining.weight ?? '—'} /{' '}
                {selectedTraining.reps ?? '—'} /{' '}
                {selectedTraining.sets ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">作成日時 / 作成者ID</dt>
              <dd className="mt-1">
                {new Date(selectedTraining.createdAt).toLocaleString('ja-JP')}{' '}
                / {selectedTraining.createdBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">最終更新日時 / 更新者ID</dt>
              <dd className="mt-1">
                {new Date(selectedTraining.updatedAt).toLocaleString('ja-JP')}{' '}
                / {selectedTraining.updatedBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">バージョン</dt>
              <dd className="mt-1">{selectedTraining.version}</dd>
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
                : '一覧からトレーニングを選択してください。'}
            </p>
          </>
        )}
      </section>
      </div>
    </div>
  );
}
