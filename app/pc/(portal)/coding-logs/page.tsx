import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import CodingLogManagement, { type CodingLogData } from './CodingLogManagement';

export default async function PcCodingLogsPage() {
  const response = await bffFetch('/coding-logs');
  if (response.status === 401) redirect('/pc/login');

  if (!response.ok) {
    return (
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">Coding Logs</h1>
        <p role="alert" className="mt-3 text-red-700">
          Coding Logs を取得できませんでした (HTTP {response.status})。
        </p>
      </section>
    );
  }

  const logs = (await response.json()) as CodingLogData[] | null;
  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">MANAGEMENT PORTAL</p>
        <h1 className="text-3xl font-semibold tracking-tight">Coding Logs</h1>
        <p className="mt-2 text-sm text-slate-500">
          解いた問題と日付、メモを記録できます。
        </p>
      </div>
      <CodingLogManagement initialLogs={logs ?? []} />
    </section>
  );
}
