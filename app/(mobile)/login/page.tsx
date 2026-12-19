'use client';

import { useLogin } from '@/hooks/useLogin';
import { usePasskeyLogin } from '@/hooks/usePasskeyLogin';

export default function LoginPage() {
  const {
    username,
    setUsername,
    password,
    setPassword,
    errorMsg,
    loading,
    handleSubmit,
  } = useLogin('/dashboard');
  const {
    errorMsg: passkeyErrorMsg,
    loading: passkeyLoading,
    handlePasskeyLogin,
  } = usePasskeyLogin('/dashboard');
  const loginError = passkeyErrorMsg || errorMsg;

  return (
    <div className="flex min-h-screen flex-col justify-center px-6 py-12 bg-slate-50">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white font-bold text-xl shadow-md mb-2">
            M
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800">
            モバイル管理ポータル
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            アカウント情報を入力してログインしてください
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white px-6 py-8 shadow-sm ring-1 ring-slate-900/5 rounded-2xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            {loginError && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 border border-red-200">
                {loginError}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                ユーザー名
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username"
                className="block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                パスワード
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition active:scale-[0.98]"
            >
              {loading ? 'ログイン中...' : 'ログイン'}
            </button>
          </form>
          <button
            type="button"
            onClick={handlePasskeyLogin}
            disabled={passkeyLoading || loading}
            className="mt-4 w-full rounded-lg border border-slate-300 px-4 py-3 text-base font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {passkeyLoading ? 'パスキーで確認中...' : 'パスキーでログイン'}
          </button>
        </div>
      </div>
    </div>
  );
}