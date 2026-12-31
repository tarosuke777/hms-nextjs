import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import MealManagementTabs, { type MealTab } from './MealManagementTabs';
import type { DailyNutritionSummaryData, FoodData, MealLogData } from './actions';

export default async function PcMealsPage({ searchParams }: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const { tab } = await searchParams;
  const initialTab: MealTab = tab === 'foods' ? 'foods' : tab === 'summary' ? 'summary' : 'logs';
  const [foodsResponse, logsResponse, summaryResponse] = await Promise.all([
    bffFetch('/foods'),
    bffFetch('/meal-logs'),
    bffFetch('/meal-logs/daily-summary'),
  ]);
  if (foodsResponse.status === 401 || logsResponse.status === 401 || summaryResponse.status === 401) redirect('/pc/login');
  const failed = !foodsResponse.ok ? foodsResponse : !logsResponse.ok ? logsResponse : !summaryResponse.ok ? summaryResponse : null;
  if (failed) return <section><h1 className="text-3xl font-semibold tracking-tight">食事管理</h1><p role="alert" className="mt-3 text-red-700">食事情報を取得できませんでした (HTTP {failed.status})。</p></section>;
  const [foods, logs, dailySummary] = await Promise.all([
    foodsResponse.json() as Promise<FoodData[] | null>,
    logsResponse.json() as Promise<MealLogData[] | null>,
    summaryResponse.json() as Promise<DailyNutritionSummaryData[] | null>,
  ]);
  return <section><div className="mb-8"><p className="mb-2 text-sm font-medium text-blue-600">MANAGEMENT PORTAL</p><h1 className="text-3xl font-semibold tracking-tight">食事管理</h1><p className="mt-2 text-sm text-slate-500">食事の履歴と食品の栄養情報を管理します。</p></div><MealManagementTabs initialTab={initialTab} foods={foods ?? []} logs={logs ?? []} dailySummary={dailySummary ?? []} /></section>;
}
