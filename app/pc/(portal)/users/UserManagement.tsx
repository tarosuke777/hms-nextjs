'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createUser, getUser, updateUser } from './actions';

type UserRole = 'ADMIN' | 'GENERAL';

export interface UserData {
  id: number;
  name: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

interface UserManagementProps {
  initialUsers: UserData[];
}

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

export default function UserManagement({
  initialUsers,
}: UserManagementProps) {
  const router = useRouter();
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('GENERAL');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const startCreate = () => {
    setSelectedUser(null);
    setIsEditing(false);
    setIsCreating(true);
    setName('');
    setRole('GENERAL');
    setPassword('');
    setError('');
  };

  const selectUser = async (user: UserData) => {
    setSelectedUser(null);
    setIsEditing(false);
    setIsCreating(false);
    setPassword('');
    setError('');
    setDetailLoading(true);

    try {
      const result = await getUser(user.id);
      if ('error' in result) {
        setError(result.error);
        return;
      }

      setSelectedUser(result.user);
      setName(result.user.name);
      setRole(result.user.role);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'ユーザー詳細の取得に失敗しました。',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const startEditing = () => {
    if (!selectedUser) return;
    setName(selectedUser.name);
    setRole(selectedUser.role);
    setPassword('');
    setIsEditing(true);
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError('');

    try {
      const result = isCreating
        ? await createUser({ name, password, role })
        : selectedUser
          ? await updateUser(selectedUser.id, {
              name,
              role,
              version: selectedUser.version,
              ...(password ? { password } : {}),
            })
          : null;

      if (!result) return;
      if ('error' in result) {
        setError(result.error);
        return;
      }

      setSelectedUser(result.user);
      setIsCreating(false);
      setIsEditing(false);
      setPassword('');
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : '通信に失敗しました。',
      );
    } finally {
      setPending(false);
    }
  };

  const activeUser = selectedUser;

  const isDetailOpen = isCreating || isEditing || selectedUser !== null || detailLoading || Boolean(error);

  return (
    <div className={`grid grid-cols-1 gap-6 transition-[grid-template-columns] duration-300 ease-in-out ${isDetailOpen ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]' : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]'}`}>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">ユーザー一覧</h2>
            <p className="mt-1 text-sm text-slate-500">
              {initialUsers.length} 人
            </p>
          </div>
          <button
            type="button"
            onClick={startCreate}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            ユーザーを登録
          </button>
        </div>

        {initialUsers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">ID</th>
                  <th className="px-3 py-2 font-medium">ユーザー名</th>
                  <th className="px-3 py-2 font-medium">権限</th>
                  <th className="px-3 py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialUsers.map((user) => (
                  <tr key={user.id}>
                    <td className="px-3 py-3 text-slate-500">{user.id}</td>
                    <td className="px-3 py-3 font-medium text-slate-800">
                      {user.name}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {user.role === 'ADMIN' ? '管理者' : '一般'}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={detailLoading}
                        onClick={() => selectUser(user)}
                        className="font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50"
                      >
                        詳細
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            登録されているユーザーはいません。
          </p>
        )}
      </section>

      <div inert={!isDetailOpen} className={`sticky top-4 self-start min-w-0 overflow-hidden transition-[opacity,transform] duration-300 ease-in-out ${isDetailOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0 max-xl:hidden'}`}>
        <section className="min-w-[18rem] rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {isCreating
              ? 'ユーザー登録'
              : isEditing
                ? 'ユーザー更新'
                : 'ユーザー詳細'}
          </h2>
          {activeUser && !isEditing && !isCreating && (
            <button
              type="button"
              onClick={startEditing}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              編集
            </button>
          )}

            <button type="button" onClick={() => { setSelectedUser(null); setIsCreating(false); setIsEditing(false); setError(''); } } className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">閉じる</button></div>

        {isCreating || isEditing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <label className="block text-sm font-medium text-slate-700">
              ユーザー名
              <input
                required
                minLength={1}
                maxLength={50}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              権限
              <select
                value={role}
                onChange={(event) =>
                  setRole(event.target.value === 'ADMIN' ? 'ADMIN' : 'GENERAL')
                }
                className={inputClass}
              >
                <option value="GENERAL">一般</option>
                <option value="ADMIN">管理者</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              パスワード
              <input
                type="password"
                required={isCreating}
                minLength={4}
                maxLength={20}
                pattern="[a-zA-Z0-9]+"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                className={inputClass}
              />
              <span className="mt-1 block text-xs font-normal text-slate-500">
                {isCreating
                  ? '4〜20文字の半角英数字'
                  : '変更する場合のみ入力（4〜20文字の半角英数字）'}
              </span>
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={pending}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {pending ? '保存中...' : '保存'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setIsEditing(false);
                  setError('');
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                キャンセル
              </button>
            </div>
          </form>
        ) : activeUser ? (
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-slate-500">ユーザーID</dt>
              <dd className="mt-1 font-medium">{activeUser.id}</dd>
            </div>
            <div>
              <dt className="text-slate-500">ユーザー名</dt>
              <dd className="mt-1 font-medium">{activeUser.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">権限</dt>
              <dd className="mt-1 font-medium">
                {activeUser.role === 'ADMIN' ? '管理者' : '一般'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">作成日時 / 作成者ID</dt>
              <dd className="mt-1">
                {new Date(activeUser.createdAt).toLocaleString('ja-JP')} /{' '}
                {activeUser.createdBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">最終更新日時 / 更新者ID</dt>
              <dd className="mt-1">
                {new Date(activeUser.updatedAt).toLocaleString('ja-JP')} /{' '}
                {activeUser.updatedBy}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">バージョン</dt>
              <dd className="mt-1">{activeUser.version}</dd>
            </div>
          </dl>
        ) : (
          <>
            {error && (
              <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
              {detailLoading
                ? 'ユーザー詳細を読み込み中...'
                : '一覧からユーザーを選択してください。'}
            </p>
          </>
        )}
      </section>
      </div>
    </div>
  );
}
