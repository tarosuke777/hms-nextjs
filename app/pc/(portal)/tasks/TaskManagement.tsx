'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createTask, deleteTask, getTask, updateTask } from './actions';

export interface TaskData {
  id: number;
  name: string | null;
  note: string | null;
  status: number;
  category: number;
  importance: number | null;
  urgency: number | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

interface TaskManagementProps {
  initialTasks: TaskData[];
}

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

const statusLabels: Record<number, string> = {
  1: '未完了',
  2: '完了',
  3: 'キャンセル',
};

const categoryLabels: Record<number, string> = {
  1: 'すぐやる',
  2: 'あとでやる',
};

const priorityLabels: Record<number, string> = {
  1: '高',
  2: '低',
};

function priorityLabel(value: number | null) {
  return value === null ? '—' : (priorityLabels[value] ?? '—');
}

export default function TaskManagement({
  initialTasks,
}: TaskManagementProps) {
  const router = useRouter();
  const [selectedTask, setSelectedTask] = useState<TaskData | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState(1);
  const [category, setCategory] = useState(1);
  const [importance, setImportance] = useState('');
  const [urgency, setUrgency] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const visibleTasks = initialTasks.filter(
    (task) =>
      (!statusFilter || task.status === Number(statusFilter)) &&
      (!categoryFilter || task.category === Number(categoryFilter)),
  );

  const setForm = (task: TaskData) => {
    setName(task.name ?? '');
    setNote(task.note ?? '');
    setStatus(task.status);
    setCategory(task.category);
    setImportance(task.importance === null ? '' : String(task.importance));
    setUrgency(task.urgency === null ? '' : String(task.urgency));
  };

  const startCreate = () => {
    setSelectedTask(null);
    setIsCreating(true);
    setIsEditing(false);
    setName('');
    setNote('');
    setStatus(1);
    setCategory(1);
    setImportance('');
    setUrgency('');
    setError('');
  };

  const selectTask = async (task: TaskData) => {
    setSelectedTask(null);
    setIsCreating(false);
    setIsEditing(false);
    setError('');
    setDetailLoading(true);

    try {
      const result = await getTask(task.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedTask(result.task);
      setForm(result.task);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'タスク詳細の取得に失敗しました。',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const startEditing = () => {
    if (!selectedTask) return;
    setForm(selectedTask);
    setIsEditing(true);
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');
    const input = {
      name,
      note,
      status,
      category,
      ...(importance ? { importance: Number(importance) } : {}),
      ...(urgency ? { urgency: Number(urgency) } : {}),
    };

    try {
      const result = isCreating
        ? await createTask(input)
        : selectedTask
          ? await updateTask(selectedTask.id, {
              ...input,
              version: selectedTask.version,
            })
          : null;

      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }

      setSelectedTask(result.task);
      setForm(result.task);
      setIsCreating(false);
      setIsEditing(false);
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'タスクの保存に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const handleDelete = async () => {
    if (
      !selectedTask ||
      !window.confirm(`「${selectedTask.name ?? '名称未設定'}」を削除しますか？`)
    ) {
      return;
    }

    setPending(true);
    setError('');
    try {
      const result = await deleteTask(selectedTask.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }
      setSelectedTask(null);
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'タスクの削除に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const isDetailOpen = isCreating || isEditing || selectedTask !== null || detailLoading || Boolean(error);

  return (
    <div className={`grid gap-6 transition-[grid-template-columns] duration-300 ease-in-out grid-cols-1 ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">タスク一覧</h2>
            <p className="mt-1 text-sm text-slate-500">
              {visibleTasks.length} / {initialTasks.length} 件
            </p>
          </div>
          <button
            type="button"
            disabled={detailLoading}
            onClick={startCreate}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            タスクを登録
          </button>
        </div>

        <div className="mb-4 flex flex-wrap gap-3">
          <label className="text-sm text-slate-600">
            状態
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="ml-2 rounded-lg border border-slate-300 bg-white px-3 py-2"
            >
              <option value="">すべて</option>
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            分類
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="ml-2 rounded-lg border border-slate-300 bg-white px-3 py-2"
            >
              <option value="">すべて</option>
              {Object.entries(categoryLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {visibleTasks.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">タスク</th>
                  <th className="px-3 py-2 font-medium">分類</th>
                  <th className="px-3 py-2 font-medium">状態</th>
                  <th className="px-3 py-2 font-medium">重要度 / 緊急度</th>
                  <th className="px-3 py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleTasks.map((task) => (
                  <tr key={task.id}>
                    <td className="max-w-64 px-3 py-3">
                      <p className="break-words font-medium text-slate-800">
                        {task.name || '名称未設定'}
                      </p>
                      {task.note && (
                        <p className="mt-1 line-clamp-2 whitespace-pre-wrap break-words text-xs text-slate-500">
                          {task.note}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {categoryLabels[task.category] ?? '不明'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {statusLabels[task.status] ?? '不明'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {priorityLabel(task.importance)} /{' '}
                      {priorityLabel(task.urgency)}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={detailLoading}
                        onClick={() => selectTask(task)}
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
            {initialTasks.length === 0
              ? 'タスクはまだ登録されていません。'
              : '条件に一致するタスクはありません。'}
          </p>
        )}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[20rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            {isCreating ? 'タスク登録' : isEditing ? 'タスク更新' : '詳細'}
          </h2>
          {selectedTask && !isEditing && !isCreating && (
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

            <button type="button" onClick={() => { setSelectedTask(null); setIsCreating(false); setIsEditing(false); setError(''); } } className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">閉じる</button></div>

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
              タスク名
              <input
                required
                maxLength={50}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              メモ
              <textarea
                rows={5}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              状態
              <select
                value={status}
                onChange={(event) => setStatus(Number(event.target.value))}
                className={inputClass}
              >
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              分類
              <select
                value={category}
                onChange={(event) => setCategory(Number(event.target.value))}
                className={inputClass}
              >
                {Object.entries(categoryLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium text-slate-700">
                重要度
                <select
                  value={importance}
                  onChange={(event) => setImportance(event.target.value)}
                  className={inputClass}
                >
                  <option value="">未設定</option>
                  {Object.entries(priorityLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                緊急度
                <select
                  value={urgency}
                  onChange={(event) => setUrgency(event.target.value)}
                  className={inputClass}
                >
                  <option value="">未設定</option>
                  {Object.entries(priorityLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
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
        ) : selectedTask ? (
          <dl className="space-y-4 text-sm">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
                {error}
              </p>
            )}
            <div>
              <dt className="text-slate-500">タスク名</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words">
                {selectedTask.name || '名称未設定'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">メモ</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words">
                {selectedTask.note || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">状態 / 分類</dt>
              <dd className="mt-1">
                {statusLabels[selectedTask.status] ?? '不明'} /{' '}
                {categoryLabels[selectedTask.category] ?? '不明'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">重要度 / 緊急度</dt>
              <dd className="mt-1">
                {priorityLabel(selectedTask.importance)} /{' '}
                {priorityLabel(selectedTask.urgency)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">最終更新日時</dt>
              <dd className="mt-1">
                {new Date(selectedTask.updatedAt).toLocaleString('ja-JP')}
              </dd>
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
                : '一覧からタスクを選択してください。'}
            </p>
          </>
        )}
      </section>
      </div>
    </div>
  );
}
