'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  createTimeLog,
  deleteTimeLog,
  getTimeLog,
  updateTimeLog,
  type TimeCategoryData,
  type TimeLogData,
} from './actions';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const blank = () => ({ logDate: today(), categoryId: '', minutes: '', seconds: '0', memo: '' });
const inputClass = 'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';

const formatLogDuration = (minutes: number, seconds: number) =>
  seconds > 0 ? `${minutes}分 ${seconds}秒` : `${minutes}分`;

export default function TimeLogManagement({
  initialLogs,
  categories,
}: {
  initialLogs: TimeLogData[];
  categories: TimeCategoryData[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<TimeLogData | null>(null);
  const [form, setForm] = useState(blank());
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));

  const fill = (log: TimeLogData) =>
    setForm({
      logDate: log.logDate.slice(0, 10),
      categoryId: String(log.categoryId),
      minutes: String(log.minutes),
      seconds: String(log.seconds),
      memo: log.memo ?? '',
    });

  const choose = async (log: TimeLogData) => {
    setError('');
    const result = await getTimeLog(log.id);
    if ('error' in result) setError(result.error);
    else {
      setSelected(result.value);
      fill(result.value);
      setCreating(false);
      setEditing(false);
    }
  };

  const startCreate = () => {
    setSelected(null);
    setForm({ ...blank(), categoryId: categories[0] ? String(categories[0].id) : '' });
    setCreating(true);
    setEditing(true);
    setError('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError('');
    const input = {
      logDate: form.logDate,
      categoryId: Number(form.categoryId),
      minutes: Number(form.minutes),
      seconds: form.seconds === '' ? 0 : Number(form.seconds),
      memo: form.memo,
    };
    try {
      const result = creating
        ? await createTimeLog(input)
        : selected
          ? await updateTimeLog(selected.id, { ...input, version: selected.version })
          : null;
      if (result && 'error' in result) setError(result.error);
      else if (result && 'value' in result) {
        setSelected(result.value);
        fill(result.value);
        setCreating(false);
        setEditing(false);
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '時間履歴の保存に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    if (!selected || !window.confirm(`${selected.logDate} の時間履歴を削除しますか？`)) return;
    setPending(true);
    setError('');
    try {
      const result = await deleteTimeLog(selected.id);
      if ('error' in result) setError(result.error);
      else {
        setSelected(null);
        setEditing(false);
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '時間履歴の削除に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">時間履歴一覧</h2>
            <p className="mt-1 text-sm text-slate-500">{initialLogs.length} 件</p>
          </div>
          <button
            type="button"
            disabled={!categories.length}
            onClick={startCreate}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            記録を登録
          </button>
        </div>
        {initialLogs.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2">日付</th>
                  <th className="px-3 py-2">カテゴリ</th>
                  <th className="px-3 py-2 text-right">時間</th>
                </tr>
              </thead>
              <tbody>
                {[...initialLogs]
                  .sort((a, b) => b.logDate.localeCompare(a.logDate))
                  .map((log) => (
                    <tr key={log.id} className="border-b border-slate-100">
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => void choose(log)}
                          className="font-medium text-blue-700 hover:underline"
                        >
                          {log.logDate}
                        </button>
                      </td>
                      <td className="px-3 py-3">
                        {categoryNames.get(log.categoryId) ?? `不明 (#${log.categoryId})`}
                      </td>
                      <td className="px-3 py-3 text-right">
                        {formatLogDuration(log.minutes, log.seconds)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            時間履歴はありません。
          </p>
        )}
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">
          {creating
            ? '時間記録の登録'
            : selected
              ? `${selected.logDate} の記録`
              : '時間履歴の詳細'}
        </h2>
        {error && (
          <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {editing ? (
          <form onSubmit={submit} className="space-y-3">
            <label className="block text-sm font-medium">
              記録日
              <input
                required
                type="date"
                value={form.logDate}
                onChange={(e) => setForm({ ...form, logDate: e.target.value })}
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium">
              カテゴリ
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className={inputClass}
              >
                <option value="">選択してください</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">
                分
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={form.minutes}
                  onChange={(e) => setForm({ ...form, minutes: e.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="block text-sm font-medium">
                秒
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.seconds}
                  onChange={(e) => setForm({ ...form, seconds: e.target.value })}
                  className={inputClass}
                />
              </label>
            </div>
            <label className="block text-sm font-medium">
              メモ
              <textarea
                rows={3}
                value={form.memo}
                onChange={(e) => setForm({ ...form, memo: e.target.value })}
                className={inputClass}
              />
            </label>
            <div className="flex gap-2">
              <button
                disabled={pending}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {pending ? '保存中...' : '保存'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setCreating(false);
                  setError('');
                }}
                className="rounded-lg border px-4 py-2 text-sm"
              >
                キャンセル
              </button>
            </div>
          </form>
        ) : selected ? (
          <>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-slate-500">カテゴリ</dt>
                <dd className="mt-1">
                  {categoryNames.get(selected.categoryId) ?? `不明 (#${selected.categoryId})`}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">時間</dt>
                <dd className="mt-1">{formatLogDuration(selected.minutes, selected.seconds)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">メモ</dt>
                <dd className="mt-1 whitespace-pre-wrap">{selected.memo || '—'}</dd>
              </div>
            </dl>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  fill(selected);
                  setEditing(true);
                }}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
              >
                編集
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => void remove()}
                className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700"
              >
                削除
              </button>
            </div>
          </>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            一覧から時間履歴を選択してください。
          </p>
        )}
      </section>
    </div>
  );
}
