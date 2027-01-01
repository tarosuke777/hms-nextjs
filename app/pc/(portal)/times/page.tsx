import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import TimeManagementTabs, { type TimeTab } from './TimeManagementTabs';
import type { DailyTimeSummaryData, TimeCategoryData, TimeLogData } from './actions';

export default async function PcTimesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { tab } = await searchParams;
  const initialTab: TimeTab = tab === 'categories' ? 'categories' : tab === 'summary' ? 'summary' : 'logs';
  const [categoriesResponse, logsResponse, summaryResponse] = await Promise.all([
    bffFetch('/time-categories'),
    bffFetch('/time-logs'),
    bffFetch('/time-logs/daily-summary'),
  ]);
  if (
    categoriesResponse.status === 401 ||
    logsResponse.status === 401 ||
    summaryResponse.status === 401
  ) {
    redirect('/pc/login');
  }
  const failed = !categoriesResponse.ok
    ? categoriesResponse
    : !logsResponse.ok
      ? logsResponse
      : !summaryResponse.ok
        ? summaryResponse
        : null;
  if (failed) {
    return (
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">時間管理</h1>
        <p role="alert" className="mt-3 text-red-700">
          時間情報を取得できませんでした (HTTP {failed.status})。
        </p>
      </section>
    );
  }
  const [categories, logs, dailySummary] = await Promise.all([
    categoriesResponse.json() as Promise<TimeCategoryData[] | null>,
    logsResponse.json() as Promise<TimeLogData[] | null>,
    summaryResponse.json() as Promise<DailyTimeSummaryData[] | null>,
  ]);
  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">MANAGEMENT PORTAL</p>
        <h1 className="text-3xl font-semibold tracking-tight">時間管理</h1>
        <p className="mt-2 text-sm text-slate-500">時間の履歴とカテゴリ、日別集計を管理します。</p>
      </div>
      <TimeManagementTabs
        initialTab={initialTab}
        categories={categories ?? []}
        logs={logs ?? []}
        dailySummary={dailySummary ?? []}
      />
    </section>
  );
}
