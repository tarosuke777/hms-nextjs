import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import TrainingManagementTabs, {
  type ManagementTab,
} from './TrainingManagementTabs';
import type { TrainingMenuData } from './TrainingMenuManagement';
import type {
  TargetAreaData,
  TrainingData,
} from './TrainingRecordManagement';

export default async function PcTrainingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { tab } = await searchParams;
  const initialTab: ManagementTab = tab === 'menus' ? 'menus' : 'trainings';
  const [menusResponse, trainingsResponse, areasResponse] = await Promise.all([
    bffFetch('/training-menus'),
    bffFetch('/trainings'),
    bffFetch('/target-areas'),
  ]);

  if (
    menusResponse.status === 401 ||
    trainingsResponse.status === 401 ||
    areasResponse.status === 401
  ) {
    redirect('/pc/login');
  }

  if (!menusResponse.ok || !trainingsResponse.ok || !areasResponse.ok) {
    const failedResponse = !menusResponse.ok
      ? menusResponse
      : !trainingsResponse.ok
        ? trainingsResponse
        : areasResponse;
    return (
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">
          トレーニング管理
        </h1>
        <p role="alert" className="mt-3 text-red-700">
          トレーニング情報を取得できませんでした (HTTP{' '}
          {failedResponse.status})。
        </p>
      </section>
    );
  }

  const [menus, trainings, areas] = await Promise.all([
    menusResponse.json() as Promise<TrainingMenuData[] | null>,
    trainingsResponse.json() as Promise<TrainingData[] | null>,
    areasResponse.json() as Promise<TargetAreaData[] | null>,
  ]);

  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">
          MANAGEMENT PORTAL
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          トレーニング管理
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          トレーニングメニューと実績を管理します。
        </p>
      </div>
      <TrainingManagementTabs
        initialTab={initialTab}
        initialMenus={menus ?? []}
        initialTrainings={trainings ?? []}
        targetAreas={areas ?? []}
      />
    </section>
  );
}
