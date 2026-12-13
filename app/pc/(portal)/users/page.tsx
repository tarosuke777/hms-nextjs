import Link from 'next/link';
import { redirect } from 'next/navigation';
import { bffFetch } from '@/lib/bff-client';
import UserManagement, { type UserData } from './UserManagement';

export default async function PcUsersPage() {
  const response = await bffFetch('/users');

  if (response.status === 401) redirect('/pc/login');

  if (response.status === 403) {
    return (
      <>
        <h1 className="text-2xl font-semibold text-slate-900">
          管理者専用ページ
        </h1>
        <p className="mt-3 text-slate-600">
          ユーザー管理は管理者のみ利用できます。
        </p>
        <Link
          href="/pc/dashboard"
          className="mt-6 inline-flex font-medium text-blue-600 hover:text-blue-700"
        >
          ダッシュボードへ戻る
        </Link>
      </>
    );
  }

  if (!response.ok) {
    return (
      <>
        <h1 className="text-2xl font-semibold text-slate-900">ユーザー管理</h1>
        <p role="alert" className="mt-3 text-red-700">
          ユーザー一覧を取得できませんでした (HTTP {response.status})。
        </p>
      </>
    );
  }

  const users = ((await response.json()) as UserData[] | null) ?? [];

  return (
    <>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">
          MANAGEMENT PORTAL
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">ユーザー管理</h1>
        <p className="mt-2 text-sm text-slate-500">
          ユーザーの登録、参照、更新を行います。
        </p>
      </div>
      <UserManagement initialUsers={users} />
    </>
  );
}
