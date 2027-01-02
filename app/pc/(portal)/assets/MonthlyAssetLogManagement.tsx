'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { assetCategoryLabel } from './AssetItemManagement';
import {
  createMonthlyAssetLog,
  deleteMonthlyAssetLog,
  getMonthlyAssetLog,
  updateMonthlyAssetLog,
  type AssetItemData,
  type MonthlyAssetLogData,
} from './actions';

const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const blank = () => ({
  targetMonth: currentMonth(),
  assetItemId: '',
  evaluationAmount: '',
  memo: '',
});
const inputClass = 'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';

const formatYen = (amount: number) => `${amount.toLocaleString('ja-JP')}円`;

export default function MonthlyAssetLogManagement({
  initialLogs,
  items,
}: {
  initialLogs: MonthlyAssetLogData[];
  items: AssetItemData[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<MonthlyAssetLogData | null>(null);
  const [form, setForm] = useState(blank());
  const [filterMonth, setFilterMonth] = useState('');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const itemMap = new Map(items.map((item) => [item.id, item]));

  const visibleLogs = [
    ...(filterMonth
      ? initialLogs.filter((log) => log.targetMonth.slice(0, 7) === filterMonth)
      : initialLogs),
  ].sort((a, b) => {
    const monthDiff = b.targetMonth.localeCompare(a.targetMonth);
    if (monthDiff !== 0) return monthDiff;
    const nameA = itemMap.get(a.assetItemId)?.name ?? '';
    const nameB = itemMap.get(b.assetItemId)?.name ?? '';
    return nameA.localeCompare(nameB, 'ja');
  });

  const fill = (log: MonthlyAssetLogData) =>
    setForm({
      targetMonth: log.targetMonth.slice(0, 7),
      assetItemId: String(log.assetItemId),
      evaluationAmount: String(log.evaluationAmount),
      memo: log.memo ?? '',
    });

  const choose = async (log: MonthlyAssetLogData) => {
    setError('');
    const result = await getMonthlyAssetLog(log.id);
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
    setForm({
      ...blank(),
      targetMonth: filterMonth || currentMonth(),
      assetItemId: items[0] ? String(items[0].id) : '',
    });
    setCreating(true);
    setEditing(true);
    setError('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError('');
    const input = {
      targetMonth: form.targetMonth,
      assetItemId: Number(form.assetItemId),
      evaluationAmount: Number(form.evaluationAmount),
      memo: form.memo,
    };
    try {
      const result = creating
        ? await createMonthlyAssetLog(input)
        : selected
          ? await updateMonthlyAssetLog(selected.id, { ...input, version: selected.version })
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
      setError(e instanceof Error ? e.message : '月次資産ログの保存に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    if (!selected || !window.confirm(`${selected.targetMonth} の月次資産ログを削除しますか？`)) {
      return;
    }
    setPending(true);
    setError('');
    try {
      const result = await deleteMonthlyAssetLog(selected.id);
      if ('error' in result) setError(result.error);
      else {
        setSelected(null);
        setEditing(false);
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '月次資産ログの削除に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  const totalAmount = visibleLogs.reduce((sum, log) => sum + log.evaluationAmount, 0);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">月次資産ログ一覧</h2>
            <p className="mt-1 text-sm text-slate-500">
              {visibleLogs.length} 件 / 合計 {formatYen(totalAmount)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <span className="whitespace-nowrap">対象月</span>
              <input
                type="month"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </label>
            {filterMonth && (
              <button
                type="button"
                onClick={() => setFilterMonth('')}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
              >
                クリア
              </button>
            )}
            <button
              type="button"
              disabled={!items.length}
              onClick={startCreate}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              記録を登録
            </button>
          </div>
        </div>
        {visibleLogs.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2">対象月</th>
                  <th className="px-3 py-2">資産項目</th>
                  <th className="px-3 py-2">区分</th>
                  <th className="px-3 py-2 text-right">評価額</th>
                </tr>
              </thead>
              <tbody>
                {visibleLogs.map((log) => {
                  const item = itemMap.get(log.assetItemId);
                  return (
                    <tr key={log.id} className="border-b border-slate-100">
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => void choose(log)}
                          className="font-medium text-blue-700 hover:underline"
                        >
                          {log.targetMonth}
                        </button>
                      </td>
                      <td className="px-3 py-3">
                        {item ? item.name : `不明 (#${log.assetItemId})`}
                      </td>
                      <td className="px-3 py-3">
                        {item ? assetCategoryLabel(item.category) : '—'}
                      </td>
                      <td className="px-3 py-3 text-right">{formatYen(log.evaluationAmount)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            月次資産ログはありません。
          </p>
        )}
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">
          {creating
            ? '月次資産ログの登録'
            : selected
              ? `${selected.targetMonth} の記録`
              : '月次資産ログの詳細'}
        </h2>
        {error && (
          <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {editing ? (
          <form onSubmit={submit} className="space-y-3">
            <label className="block text-sm font-medium">
              対象月
              <input
                required
                type="month"
                value={form.targetMonth}
                onChange={(e) => setForm({ ...form, targetMonth: e.target.value })}
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium">
              資産項目
              <select
                required
                value={form.assetItemId}
                onChange={(e) => setForm({ ...form, assetItemId: e.target.value })}
                className={inputClass}
              >
                <option value="">選択してください</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}（{assetCategoryLabel(item.category)}）
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              評価額（円）
              <input
                required
                type="number"
                step="1"
                value={form.evaluationAmount}
                onChange={(e) => setForm({ ...form, evaluationAmount: e.target.value })}
                className={inputClass}
              />
            </label>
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
                <dt className="text-slate-500">資産項目</dt>
                <dd className="mt-1">
                  {itemMap.get(selected.assetItemId)?.name ?? `不明 (#${selected.assetItemId})`}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">区分</dt>
                <dd className="mt-1">
                  {itemMap.get(selected.assetItemId)
                    ? assetCategoryLabel(itemMap.get(selected.assetItemId)!.category)
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">評価額</dt>
                <dd className="mt-1">{formatYen(selected.evaluationAmount)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">メモ</dt>
                <dd className="mt-1 whitespace-pre-wrap">{selected.memo || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">更新日時</dt>
                <dd className="mt-1">{new Date(selected.updatedAt).toLocaleString('ja-JP')}</dd>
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
            一覧から月次資産ログを選択してください。
          </p>
        )}
      </section>
    </div>
  );
}
