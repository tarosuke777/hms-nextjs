import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import type { MemoryNoteData, MemoryNoteKind } from './actions';
import MemoryNoteManagement from './MemoryNoteManagement';

export default async function PcMemoryNotesPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string | string[] }>;
}) {
  const { kind } = await searchParams;
  const kindParam = Array.isArray(kind) ? kind[0] : kind;
  const initialKind: MemoryNoteKind | 'ALL' =
    kindParam === 'RECALL' || kindParam === 'IMAGINE' ? kindParam : 'ALL';

  const endpoint =
    initialKind === 'ALL' ? '/memory-notes' : `/memory-notes?kind=${initialKind}`;
  const response = await bffFetch(endpoint);
  if (response.status === 401) redirect('/pc/login');

  if (!response.ok) {
    return (
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">メモリノート管理</h1>
        <p role="alert" className="mt-3 text-red-700">
          メモリノート一覧を取得できませんでした (HTTP {response.status})。
        </p>
      </section>
    );
  }

  const notes = ((await response.json()) as MemoryNoteData[] | null) ?? [];
  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">MANAGEMENT PORTAL</p>
        <h1 className="text-3xl font-semibold tracking-tight">メモリノート管理</h1>
        <p className="mt-2 text-sm text-slate-500">
          想起（RECALL）・想像（IMAGINE）のノートをきっかけや本文とともに管理できます。
        </p>
      </div>
      <MemoryNoteManagement initialNotes={notes} initialKind={initialKind} />
    </section>
  );
}
