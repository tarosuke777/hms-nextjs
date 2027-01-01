'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import TimeCategoryManagement from './TimeCategoryManagement';
import TimeDailySummary from './TimeDailySummary';
import TimeLogManagement from './TimeLogManagement';
import type { DailyTimeSummaryData, TimeCategoryData, TimeLogData } from './actions';

export type TimeTab = 'logs' | 'categories' | 'summary';

export default function TimeManagementTabs({
  initialTab,
  categories,
  logs,
  dailySummary,
}: {
  initialTab: TimeTab;
  categories: TimeCategoryData[];
  logs: TimeLogData[];
  dailySummary: DailyTimeSummaryData[];
}) {
  const [tab, setTab] = useState(initialTab);
  const router = useRouter();
  const changeTab = (next: TimeTab) => {
    setTab(next);
    router.replace(next === 'logs' ? '/pc/times' : `/pc/times?tab=${next}`, { scroll: false });
  };
  return (
    <div>
      <div className="mb-6 flex gap-2 border-b border-slate-200" role="tablist" aria-label="時間管理">
        {(
          [
            ['logs', `時間履歴 (${logs.length})`],
            ['categories', `カテゴリマスタ (${categories.length})`],
            ['summary', `集計 (${dailySummary.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => changeTab(key)}
            className={`border-b-2 px-4 py-3 text-sm font-medium ${
              tab === key
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'logs' ? (
        <TimeLogManagement initialLogs={logs} categories={categories} />
      ) : tab === 'categories' ? (
        <TimeCategoryManagement initialCategories={categories} />
      ) : (
        <TimeDailySummary initialSummary={dailySummary} />
      )}
    </div>
  );
}
