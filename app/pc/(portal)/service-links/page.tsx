import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import ServiceLinkManagement, { type ServiceLinkData } from './ServiceLinkManagement';

export default async function PcServiceLinksPage() {
  const response = await bffFetch('/service-links');

  if (response.status === 401) redirect('/pc/login');

  if (!response.ok) {
    return (
      <>
        <h1 className="text-2xl font-semibold text-slate-900">サービスリンク管理</h1>
        <p role="alert" className="mt-3 text-red-700">
          サービスリンク一覧を取得できませんでした (HTTP {response.status})。
        </p>
      </>
    );
  }

  const serviceLinks = ((await response.json()) as ServiceLinkData[] | null) ?? [];

  return (
    <>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">MANAGEMENT PORTAL</p>
        <h1 className="text-3xl font-semibold tracking-tight">サービスリンク管理</h1>
        <p className="mt-2 text-sm text-slate-500">
          サービスリンクの登録、参照、更新、削除を行います。
        </p>
      </div>
      <ServiceLinkManagement initialServiceLinks={serviceLinks} />
    </>
  );
}
