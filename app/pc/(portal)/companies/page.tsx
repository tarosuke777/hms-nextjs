import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import CompanyManagement, { type CompanyData } from './CompanyManagement';

export default async function PcCompaniesPage() {
  const response = await bffFetch('/companies');

  if (response.status === 401) redirect('/pc/login');

  if (!response.ok) {
    return (
      <>
        <h1 className="text-2xl font-semibold text-slate-900">企業管理</h1>
        <p role="alert" className="mt-3 text-red-700">
          企業一覧を取得できませんでした (HTTP {response.status})。
        </p>
      </>
    );
  }

  const companies = ((await response.json()) as CompanyData[] | null) ?? [];

  return (
    <>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">
          MANAGEMENT PORTAL
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">企業管理</h1>
        <p className="mt-2 text-sm text-slate-500">
          企業の登録、参照、更新、削除を行います。
        </p>
      </div>
      <CompanyManagement initialCompanies={companies} />
    </>
  );
}
