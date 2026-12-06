import Link from 'next/link';
import LogoutButton from '@/app/dashboard/LogoutButton';

const sections = [
  {
    title: '本',
    description: '登録した本の一覧を確認できます。',
    href: '/books',
    label: '本を開く',
    badge: 'BOOKS',
  },
  {
    title: '動画',
    description: '登録した動画の一覧を確認できます。',
    href: '/movies',
    label: '動画を開く',
    badge: 'VIDEOS',
  },
];

export default function PcDashboardPage() {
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
            aria-current="page"
            className="flex items-center gap-3 rounded-lg bg-blue-50 px-3 py-2.5 text-sm font-medium text-blue-700"
          >
            <span className="w-5 text-center">⌂</span>
            ダッシュボード
          </Link>
          {sections.map((section) => (
            <Link
              key={section.href}
              href={section.href}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <span className="w-5 text-center">{section.title}</span>
              {section.title}の管理
            </Link>
          ))}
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
          <div className="mb-10">
            <p className="mb-2 text-sm font-medium text-blue-600">
              MANAGEMENT PORTAL
            </p>
            <h1 className="text-3xl font-semibold tracking-tight">
              ダッシュボード
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              管理したいコンテンツを選択してください。
            </p>
          </div>

          <section aria-label="管理メニュー">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">コンテンツ管理</h2>
              <span className="text-xs text-slate-400">2 メニュー</span>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              {sections.map((section) => (
                <article
                  key={section.href}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-200 hover:shadow-md"
                >
                  <div className="mb-6 flex items-start justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-lg font-semibold text-blue-700">
                      {section.title}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-500">
                      {section.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold">
                    {section.title}の管理
                  </h3>
                  <p className="mt-2 min-h-6 text-sm text-slate-500">
                    {section.description}
                  </p>
                  <Link
                    href={section.href}
                    className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
                  >
                    {section.label}
                    <span aria-hidden="true">→</span>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
