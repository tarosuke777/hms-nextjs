'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import FoodManagement from './FoodManagement';
import MealDailySummary from './MealDailySummary';
import MealLogManagement from './MealLogManagement';
import type { DailyNutritionSummaryData, FoodData, MealLogData } from './actions';

export type MealTab = 'logs' | 'foods' | 'summary';

export default function MealManagementTabs({ initialTab, foods, logs, dailySummary }: {
  initialTab: MealTab;
  foods: FoodData[];
  logs: MealLogData[];
  dailySummary: DailyNutritionSummaryData[];
}) {
  const [tab, setTab] = useState(initialTab);
  const router = useRouter();
  const changeTab = (next: MealTab) => {
    setTab(next);
    router.replace(next === 'logs' ? '/pc/meals' : `/pc/meals?tab=${next}`, { scroll: false });
  };
  return <div>
    <div className="mb-6 flex gap-2 border-b border-slate-200" role="tablist" aria-label="食事管理">
      {([['logs', `食事履歴 (${logs.length})`], ['foods', `食品マスタ (${foods.length})`], ['summary', `集計 (${dailySummary.length})`]] as const).map(([key, label]) =>
        <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => changeTab(key)} className={`border-b-2 px-4 py-3 text-sm font-medium ${tab === key ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>{label}</button>
      )}
    </div>
    {tab === 'logs' ? <MealLogManagement initialLogs={logs} foods={foods} /> : tab === 'foods' ? <FoodManagement initialFoods={foods} /> : <MealDailySummary initialSummary={dailySummary} />}
  </div>;
}
