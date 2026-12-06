'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function PcLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'ログインに失敗しました');
      }

      router.push('/pc/dashboard');
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '通信エラーが発生しました',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-white md:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-slate-950 px-12 py-10 text-white md:flex md:flex-col md:justify-between lg:px-20">
        <div className="absolute -right-36 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -right-20 -top-16 h-64 w-64 rounded-full border border-white/10" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500 text-xl font-bold shadow-lg shadow-blue-950/40">
            H
          </div>
          <span className="text-lg font-semibold tracking-wide">HMS</span>
        </div>

        <div className="relative max-w-lg pb-12">
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-blue-300">
            Management Portal
          </p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight lg:text-5xl">
            日々の管理を、
            <br />
            もっとシンプルに。
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-slate-300">
            本や動画、トレーニングの情報をひとつの場所で管理できます。
          </p>
        </div>

        <p className="relative text-xs text-slate-400">
          © {new Date().getFullYear()} HMS Management Portal
        </p>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-10 md:hidden">
            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold text-white">
              H
            </div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">
              HMS Management Portal
            </p>
          </div>

          <div className="mb-8">
            <p className="mb-2 text-sm font-medium text-blue-600">
              PC版ポータル
            </p>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
              おかえりなさい
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              アカウント情報を入力してログインしてください。
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {errorMsg}
              </div>
            )}

            <div>
              <label
                htmlFor="username"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                ユーザー名
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ユーザー名を入力"
                className="block w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                パスワード
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="パスワードを入力"
                className="block w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'ログイン中...' : 'ログイン'}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-500">
            モバイル版をお使いの方は{' '}
            <Link
              href="/login"
              className="font-medium text-blue-600 hover:text-blue-700"
            >
              こちら
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
