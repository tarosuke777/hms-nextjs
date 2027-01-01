'use client';

import { useState, type FormEvent } from 'react';
import { getTimeLogDailySummary, type DailyTimeSummaryData } from './actions';

const inputClass = 'mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm';

function formatSeconds(totalSeconds: number) {
  const rounded = Math.round(totalSeconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;
  if (hours > 0) {
    return `${hours}時間${minutes}分${seconds > 0 ? `${seconds}秒` : ''}`;
  }
  if (minutes > 0) {
    return `${minutes}分${seconds > 0 ? `${seconds}秒` : ''}`;
  }
  return `${seconds}秒`;
}

export default function TimeDailySummary({
  initialSummary,
}: {
  initialSummary: DailyTimeSummaryData[];
}) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filteredRows, setFilteredRows] = useState<DailyTimeSummaryData[] | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const rows = [...(filteredRows ?? initialSummary)].sort((a, b) =>
    b.logDate.localeCompare(a.logDate),
  );

  const totals = rows.reduce(
    (acc, row) => ({
      totalSeconds: acc.totalSeconds + row.totalSeconds,
      advanceSeconds: acc.advanceSeconds + row.advanceSeconds,
      conditionSeconds: acc.conditionSeconds + row.conditionSeconds,
      leisureSeconds: acc.leisureSeconds + row.leisureSeconds,
    }),
    { totalSeconds: 0, advanceSeconds: 0, conditionSeconds: 0, leisureSeconds: 0 },
  );
  const averageSeconds = rows.length ? totals.totalSeconds / rows.length : 0;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const result = await getTimeLogDailySummary({ startDate, endDate });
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
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {(
          [
            ['日数', `${rows.length} 日`],
            ['合計時間', formatSeconds(totals.totalSeconds)],
            ['平均時間 / 日', formatSeconds(averageSeconds)],
            ['前進・資産形成系 合計', formatSeconds(totals.advanceSeconds)],
            ['コンディショニング系 合計', formatSeconds(totals.conditionSeconds)],
            ['娯楽・受動インプット系 合計', formatSeconds(totals.leisureSeconds)],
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
          <h2 className="text-lg font-semibold">日別時間集計</h2>
          <p className="mt-1 text-sm text-slate-500">{rows.length} 件</p>
        </div>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2">日付</th>
                  <th className="px-3 py-2 text-right">合計</th>
                  <th className="px-3 py-2 text-right">前進・資産形成系</th>
                  <th className="px-3 py-2 text-right">コンディショニング系</th>
                  <th className="px-3 py-2 text-right">娯楽・受動インプット系</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.logDate} className="border-b border-slate-100">
                    <td className="px-3 py-3 font-medium text-slate-900">{row.logDate}</td>
                    <td className="px-3 py-3 text-right">{formatSeconds(row.totalSeconds)}</td>
                    <td className="px-3 py-3 text-right">{formatSeconds(row.advanceSeconds)}</td>
                    <td className="px-3 py-3 text-right">{formatSeconds(row.conditionSeconds)}</td>
                    <td className="px-3 py-3 text-right">{formatSeconds(row.leisureSeconds)}</td>
                  </tr>
                ))}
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
