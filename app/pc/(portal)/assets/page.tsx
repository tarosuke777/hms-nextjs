import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import AssetManagementTabs, { type AssetTab } from './AssetManagementTabs';
import type { AssetItemData, MonthlyAssetLogData } from './actions';

export default async function PcAssetsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { tab } = await searchParams;
  const initialTab: AssetTab = tab === 'items' ? 'items' : 'logs';
  const [itemsResponse, logsResponse] = await Promise.all([
    bffFetch('/asset-items'),
    bffFetch('/monthly-asset-logs'),
  ]);
  if (itemsResponse.status === 401 || logsResponse.status === 401) {
    redirect('/pc/login');
  }
  const failed = !itemsResponse.ok ? itemsResponse : !logsResponse.ok ? logsResponse : null;
  if (failed) {
    return (
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">資産管理</h1>
        <p role="alert" className="mt-3 text-red-700">
          資産情報を取得できませんでした (HTTP {failed.status})。
        </p>
      </section>
    );
  }
  const [items, logs] = await Promise.all([
    itemsResponse.json() as Promise<AssetItemData[] | null>,
    logsResponse.json() as Promise<MonthlyAssetLogData[] | null>,
  ]);
  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">MANAGEMENT PORTAL</p>
        <h1 className="text-3xl font-semibold tracking-tight">資産管理</h1>
        <p className="mt-2 text-sm text-slate-500">資産項目と月次の評価額ログを管理します。</p>
      </div>
      <AssetManagementTabs
        initialTab={initialTab}
        items={items ?? []}
        logs={logs ?? []}
      />
    </section>
  );
}
