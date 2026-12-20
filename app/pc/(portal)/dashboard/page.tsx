import Link from 'next/link';

const sections = [
  {
    title: '本・書籍',
    description: '本・著者の情報と読書履歴を管理できます。',
    href: '/pc/books',
    label: '本・書籍を管理',
    badge: 'BOOKS',
  },
  {
    title: '動画',
    description: '登録した動画の一覧を確認できます。',
    href: '/pc/movies',
    label: '動画を開く',
    badge: 'VIDEOS',
  },
  {
    title: 'ゲーム動画',
    description: 'ゲーム動画を一覧から再生できます。',
    href: '/pc/game-videos',
    label: 'ゲーム動画を開く',
    badge: 'GAME VIDEOS',
  },
  {
    title: 'トレーニング',
    description: 'トレーニングメニューと実績を管理できます。',
    href: '/pc/trainings',
    label: 'トレーニングを管理',
    badge: 'TRAINING',
  },
  {
    title: '活動ログ',
    description: '書籍・動画・ゲーム動画の活動記録を管理できます。',
    href: '/pc/activity-logs',
    label: '活動ログを管理',
    badge: 'ACTIVITY LOGS',
  },
];

export default function PcDashboardPage() {
  return (
    <>
      <div className="mb-10">
        <p className="mb-2 text-sm font-medium text-blue-600">
          MANAGEMENT PORTAL
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">ダッシュボード</h1>
        <p className="mt-2 text-sm text-slate-500">
          管理したいコンテンツを選択してください。
        </p>
      </div>

      <section aria-label="管理メニュー">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">コンテンツ管理</h2>
          <span className="text-xs text-slate-400">7 メニュー</span>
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
              <h3 className="text-lg font-semibold">{section.title}の管理</h3>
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
          <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-200 hover:shadow-md">
            <div className="mb-6 flex items-start justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-lg font-semibold text-blue-700">
                人
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-500">
                USERS
              </span>
            </div>
            <h3 className="text-lg font-semibold">ユーザー管理</h3>
            <p className="mt-2 min-h-6 text-sm text-slate-500">
              ユーザーの登録、参照、更新を行います。
            </p>
            <Link
              href="/pc/users"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              ユーザーを管理
              <span aria-hidden="true">→</span>
            </Link>
          </article>
          <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-200 hover:shadow-md">
            <div className="mb-6 flex items-start justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-lg font-semibold text-blue-700">
                ♪
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-500">
                MUSIC
              </span>
            </div>
            <h3 className="text-lg font-semibold">音楽管理</h3>
            <p className="mt-2 min-h-6 text-sm text-slate-500">
              音楽とアーティストの関連を管理できます。
            </p>
            <Link
              href="/pc/music"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              音楽を管理
              <span aria-hidden="true">→</span>
            </Link>
          </article>
        </div>
      </section>
    </>
  );
}
