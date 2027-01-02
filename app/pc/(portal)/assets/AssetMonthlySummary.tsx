'use client';

import { useState, type FormEvent } from 'react';
import { getMonthlyAssetLogSummary, type MonthlyAssetSummaryData } from './actions';

const inputClass = 'mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm';

function formatYen(amount: number) {
  return `${amount.toLocaleString('ja-JP')}円`;
}

function formatDiffYen(diff: number) {
  const sign = diff > 0 ? '+' : '';
  return `${sign}${diff.toLocaleString('ja-JP')}円`;
}

export default function AssetMonthlySummary({
  initialSummary,
}: {
  initialSummary: MonthlyAssetSummaryData[];
}) {
  const [startMonth, setStartMonth] = useState('');
  const [endMonth, setEndMonth] = useState('');
  const [filteredRows, setFilteredRows] = useState<MonthlyAssetSummaryData[] | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const rows = [...(filteredRows ?? initialSummary)].sort((a, b) =>
    b.targetMonth.localeCompare(a.targetMonth),
  );

  const latest = rows[0] ?? null;
  const previous = rows[1] ?? null;
  const latestDiff = latest && previous ? latest.totalAmount - previous.totalAmount : null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const result = await getMonthlyAssetLogSummary({ startMonth, endMonth });
      if ('error' in result) setError(result.error);
      else setFilteredRows(result.value);
    } catch (e) {
      setError(e instanceof Error ? e.message : '月次集計の取得に失敗しました。');
    } finally {
      setPending(false);
    }
  };

  const reset = () => {
    setStartMonth('');
    setEndMonth('');
    setFilteredRows(null);
    setError('');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">期間絞り込み</h2>
        <form onSubmit={submit} className="flex flex-wrap items-end gap-4">
          <label className="text-sm font-medium">
            開始月
            <input
              type="month"
              value={startMonth}
              onChange={(e) => setStartMonth(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="text-sm font-medium">
            終了月
            <input
              type="month"
              value={endMonth}
              onChange={(e) => setEndMonth(e.target.value)}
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
              disabled={pending || (!startMonth && !endMonth && filteredRows === null)}
              onClick={reset}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              条件クリア
            </button>
          </div>
        </form>
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {(
          [
            ['対象月数', `${rows.length} ヶ月`],
            [
              latest ? `合計資産 (${latest.targetMonth})` : '合計資産',
              latest ? formatYen(latest.totalAmount) : '—',
            ],
            [
              latest ? `貯蓄 (${latest.targetMonth})` : '貯蓄',
              latest ? formatYen(latest.savingAmount) : '—',
            ],
            [
              latest ? `投資 (${latest.targetMonth})` : '投資',
              latest ? formatYen(latest.investmentAmount) : '—',
            ],
            ['前月比（合計）', latestDiff !== null ? formatDiffYen(latestDiff) : '—'],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-lg font-semibold">月次資産集計</h2>
          <p className="mt-1 text-sm text-slate-500">{rows.length} 件</p>
        </div>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2">対象月</th>
                  <th className="px-3 py-2 text-right">合計</th>
                  <th className="px-3 py-2 text-right">貯蓄</th>
                  <th className="px-3 py-2 text-right">投資</th>
                  <th className="px-3 py-2 text-right">前月比</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const prev = rows[index + 1];
                  const diff = prev ? row.totalAmount - prev.totalAmount : null;
                  return (
                    <tr key={row.targetMonth} className="border-b border-slate-100">
                      <td className="px-3 py-3 font-medium text-slate-900">{row.targetMonth}</td>
                      <td className="px-3 py-3 text-right">{formatYen(row.totalAmount)}</td>
                      <td className="px-3 py-3 text-right">{formatYen(row.savingAmount)}</td>
                      <td className="px-3 py-3 text-right">{formatYen(row.investmentAmount)}</td>
                      <td
                        className={`px-3 py-3 text-right ${
                          diff === null
                            ? 'text-slate-400'
                            : diff > 0
                              ? 'text-emerald-700'
                              : diff < 0
                                ? 'text-red-700'
                                : 'text-slate-600'
                        }`}
                      >
                        {diff !== null ? formatDiffYen(diff) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            集計データはありません。
          </p>
        )}
      </section>
    </div>
  );
}
