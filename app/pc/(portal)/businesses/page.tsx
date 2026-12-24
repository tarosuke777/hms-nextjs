import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import BusinessManagement, { type BusinessData } from './BusinessManagement';

export default async function PcBusinessesPage() {
  const response = await bffFetch('/businesses');
  if (response.status === 401) redirect('/pc/login');

  if (!response.ok) {
    return <section>
      <h1 className="text-3xl font-semibold tracking-tight">事業管理</h1>
      <p role="alert" className="mt-3 text-red-700">事業一覧を取得できませんでした (HTTP {response.status})。</p>
    </section>;
  }

  const businesses = ((await response.json()) as BusinessData[] | null) ?? [];
  return <section>
    <div className="mb-8">
      <p className="mb-2 text-sm font-medium text-blue-600">MANAGEMENT PORTAL</p>
      <h1 className="text-3xl font-semibold tracking-tight">事業管理</h1>
      <p className="mt-2 text-sm text-slate-500">事業情報とビジネスモデルキャンバスを管理します。</p>
    </div>
    <BusinessManagement initialBusinesses={businesses} />
  </section>;
}
