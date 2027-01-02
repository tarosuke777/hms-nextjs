'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AssetItemManagement from './AssetItemManagement';
import AssetMonthlySummary from './AssetMonthlySummary';
import MonthlyAssetLogManagement from './MonthlyAssetLogManagement';
import type { AssetItemData, MonthlyAssetLogData, MonthlyAssetSummaryData } from './actions';

export type AssetTab = 'logs' | 'items' | 'summary';

export default function AssetManagementTabs({
  initialTab,
  items,
  logs,
  monthlySummary,
}: {
  initialTab: AssetTab;
  items: AssetItemData[];
  logs: MonthlyAssetLogData[];
  monthlySummary: MonthlyAssetSummaryData[];
}) {
  const [tab, setTab] = useState(initialTab);
  const router = useRouter();
  const changeTab = (next: AssetTab) => {
    setTab(next);
    router.replace(next === 'logs' ? '/pc/assets' : `/pc/assets?tab=${next}`, { scroll: false });
  };
  return (
    <div>
      <div className="mb-6 flex gap-2 border-b border-slate-200" role="tablist" aria-label="資産管理">
        {(
          [
            ['logs', `月次資産ログ (${logs.length})`],
            ['items', `資産項目マスタ (${items.length})`],
            ['summary', `集計 (${monthlySummary.length})`],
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
        <MonthlyAssetLogManagement initialLogs={logs} items={items} />
      ) : tab === 'items' ? (
        <AssetItemManagement initialItems={items} />
      ) : (
        <AssetMonthlySummary initialSummary={monthlySummary} />
      )}
    </div>
  );
}
