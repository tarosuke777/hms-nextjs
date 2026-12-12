import Link from 'next/link';
import LogoutButton from '@/components/LogoutButton';

export default function PcPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-slate-200 bg-white px-5 py-6 lg:flex">
        <Link href="/pc/dashboard" className="flex items-center gap-3 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
            H
          </span>
          <span className="font-semibold tracking-wide">HMS</span>
        </Link>

        <p className="mb-3 mt-10 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          メニュー
        </p>
        <nav className="space-y-1">
          <Link
            href="/pc/dashboard"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <span className="w-5 text-center">⌂</span>
            ダッシュボード
          </Link>
          <Link
            href="/pc/books"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <span className="w-5 text-center">本</span>
            本の管理
          </Link>
          <Link
            href="/pc/movies"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <span className="w-5 text-center">動画</span>
            動画の管理
          </Link>
        </nav>

        <div className="mt-auto border-t border-slate-100 pt-4">
          <LogoutButton redirectTo="/pc/login" />
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6 sm:px-10">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-base font-bold text-white lg:hidden">
              H
            </span>
            <span className="text-sm font-medium text-slate-500">
              PC版ポータル
            </span>
          </div>
          <div className="lg:hidden">
            <LogoutButton redirectTo="/pc/login" />
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-6 py-10 sm:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
