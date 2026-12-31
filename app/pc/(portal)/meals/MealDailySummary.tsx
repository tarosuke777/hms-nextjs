'use client';

import { useState, type FormEvent } from 'react';
import { getMealLogDailySummary, type DailyNutritionSummaryData } from './actions';

const inputClass = 'mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm';
const formatNumber = (value: number) => value.toLocaleString('ja-JP', { maximumFractionDigits: 1 });

export default function MealDailySummary({ initialSummary }: { initialSummary: DailyNutritionSummaryData[] }) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filteredRows, setFilteredRows] = useState<DailyNutritionSummaryData[] | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const rows = [...(filteredRows ?? initialSummary)].sort((a, b) => b.eatenDate.localeCompare(a.eatenDate));

  const totals = rows.reduce(
    (acc, row) => ({
      caloriesKcal: acc.caloriesKcal + row.caloriesKcal,
      proteinG: acc.proteinG + row.proteinG,
      fatG: acc.fatG + row.fatG,
      carbsG: acc.carbsG + row.carbsG,
    }),
    { caloriesKcal: 0, proteinG: 0, fatG: 0, carbsG: 0 },
  );
  const averageCalories = rows.length ? totals.caloriesKcal / rows.length : 0;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const result = await getMealLogDailySummary({ startDate, endDate });
      if ('error' in result) setError(result.error);
      else setFilteredRows(result.value);
    } catch (e) {
      setError(e instanceof Error ? e.message : '日別集計の取得に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  const reset = () => {
    setStartDate('');
    setEndDate('');
    setFilteredRows(null);
    setError('');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">期間絞り込み</h2>
        <form onSubmit={submit} className="flex flex-wrap items-end gap-4">
          <label className="text-sm font-medium">
            開始日
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="text-sm font-medium">
            終了日
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={inputClass}
            />
          </label>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={pending}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {pending ? '集計中...' : '集計'}
            </button>
            <button
              type="button"
              disabled={pending || (!startDate && !endDate && filteredRows === null)}
              onClick={reset}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              条件クリア
            </button>
          </div>
        </form>
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {([
          ['日数', `${rows.length} 日`],
          ['合計カロリー', `${formatNumber(totals.caloriesKcal)} kcal`],
          ['平均カロリー / 日', `${formatNumber(averageCalories)} kcal`],
          ['合計 P / F / C', `${formatNumber(totals.proteinG)} / ${formatNumber(totals.fatG)} / ${formatNumber(totals.carbsG)} g`],
          ['平均 P / F / C', rows.length ? `${formatNumber(totals.proteinG / rows.length)} / ${formatNumber(totals.fatG / rows.length)} / ${formatNumber(totals.carbsG / rows.length)} g` : '0 / 0 / 0 g'],
        ] as const).map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-lg font-semibold">日別栄養集計</h2>
          <p className="mt-1 text-sm text-slate-500">{rows.length} 件</p>
        </div>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2">日付</th>
                  <th className="px-3 py-2 text-right">カロリー (kcal)</th>
                  <th className="px-3 py-2 text-right">たんぱく質 (g)</th>
                  <th className="px-3 py-2 text-right">脂質 (g)</th>
                  <th className="px-3 py-2 text-right">炭水化物 (g)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.eatenDate} className="border-b border-slate-100">
                    <td className="px-3 py-3 font-medium text-slate-900">{row.eatenDate}</td>
                    <td className="px-3 py-3 text-right">{formatNumber(row.caloriesKcal)}</td>
                    <td className="px-3 py-3 text-right">{formatNumber(row.proteinG)}</td>
                    <td className="px-3 py-3 text-right">{formatNumber(row.fatG)}</td>
                    <td className="px-3 py-3 text-right">{formatNumber(row.carbsG)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">集計データはありません。</p>
        )}
      </section>
    </div>
  );
}
