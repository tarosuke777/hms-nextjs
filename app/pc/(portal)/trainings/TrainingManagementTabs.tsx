'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import TrainingMenuManagement, {
  type TrainingMenuData,
} from './TrainingMenuManagement';
import TrainingRecordManagement, {
  type TargetAreaData,
  type TrainingData,
} from './TrainingRecordManagement';

export type ManagementTab = 'menus' | 'trainings';

interface TrainingManagementTabsProps {
  initialTab: ManagementTab;
  initialMenus: TrainingMenuData[];
  initialTrainings: TrainingData[];
  targetAreas: TargetAreaData[];
}

export default function TrainingManagementTabs({
  initialTab,
  initialMenus,
  initialTrainings,
  targetAreas,
}: TrainingManagementTabsProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(initialTab);

  const selectTab = (tab: ManagementTab) => {
    setActiveTab(tab);
    router.replace(
      tab === 'menus' ? '/pc/trainings?tab=menus' : '/pc/trainings',
      { scroll: false },
    );
  };

  return (
    <div>
      <div className="mb-6 flex gap-2 border-b border-slate-200">
        <button
          type="button"
          aria-pressed={activeTab === 'trainings'}
          onClick={() => selectTab('trainings')}
          className={`border-b-2 px-4 py-3 text-sm font-medium ${
            activeTab === 'trainings'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          トレーニング実績 ({initialTrainings.length})
        </button>
        <button
          type="button"
          aria-pressed={activeTab === 'menus'}
          onClick={() => selectTab('menus')}
          className={`border-b-2 px-4 py-3 text-sm font-medium ${
            activeTab === 'menus'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          メニュー ({initialMenus.length})
        </button>
      </div>

      {activeTab === 'menus' ? (
        <TrainingMenuManagement
          initialMenus={initialMenus}
          targetAreas={targetAreas}
        />
      ) : (
        <TrainingRecordManagement
          initialTrainings={initialTrainings}
          trainingMenus={initialMenus}
          targetAreas={targetAreas}
        />
      )}
    </div>
  );
}
