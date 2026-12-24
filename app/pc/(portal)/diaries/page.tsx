import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import DiaryManagement, { type DiaryData } from './DiaryManagement';

export default async function PcDiariesPage() {
  const response = await bffFetch('/diaries');
  if (response.status === 401) redirect('/pc/login');

  if (!response.ok) {
    return (
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">日報管理</h1>
        <p role="alert" className="mt-3 text-red-700">日報一覧を取得できませんでした (HTTP {response.status})。</p>
      </section>
    );
  }

  const diaries = ((await response.json()) as DiaryData[] | null) ?? [];
  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">MANAGEMENT PORTAL</p>
        <h1 className="text-3xl font-semibold tracking-tight">日報管理</h1>
        <p className="mt-2 text-sm text-slate-500">日々の予定、実績、楽しみ、コメントを記録できます。</p>
      </div>
      <DiaryManagement initialDiaries={diaries} />
    </section>
  );
}
