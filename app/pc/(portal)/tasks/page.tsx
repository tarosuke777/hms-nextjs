import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import TaskManagement, { type TaskData } from './TaskManagement';

export default async function PcTasksPage() {
  const response = await bffFetch('/tasks');

  if (response.status === 401) redirect('/pc/login');

  if (!response.ok) {
    return (
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">タスク管理</h1>
        <p role="alert" className="mt-3 text-red-700">
          タスク一覧を取得できませんでした (HTTP {response.status})。
        </p>
      </section>
    );
  }

  const tasks = ((await response.json()) as TaskData[] | null) ?? [];

  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">
          MANAGEMENT PORTAL
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">タスク管理</h1>
        <p className="mt-2 text-sm text-slate-500">
          タスクの登録、参照、更新、削除を行います。
        </p>
      </div>
      <TaskManagement initialTasks={tasks} />
    </section>
  );
}
