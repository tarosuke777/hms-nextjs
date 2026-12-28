'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LogoutButton from '@/components/LogoutButton';
import PasskeyRegistrationButton from '@/components/PasskeyRegistrationButton';

const navigation = [
  { href: '/pc/dashboard', label: 'ダッシュボード', icon: '⌂' },
  { href: '/pc/tasks', label: 'タスク管理', icon: '✓' },
  {
    id: 'records',
    label: '記録・ログ',
    icon: '記',
    items: [
      { href: '/pc/diaries', label: '日報管理', icon: '日' },
      { href: '/pc/trainings', label: 'トレーニング管理', icon: '運' },
      { href: '/pc/activity-logs', label: '活動ログ', icon: '記' },
      { href: '/pc/coding-logs', label: 'コーディング履歴', icon: '⌨' },
    ],
  },
  {
    id: 'media',
    label: 'メディア',
    icon: '♫',
    items: [
      { href: '/pc/books', label: '本・書籍管理', icon: '本' },
      { href: '/pc/movies', label: '動画の管理', icon: '動画' },
      { href: '/pc/images', label: '画像管理', icon: '▧' },
      { href: '/pc/game-videos', label: 'ゲーム動画', icon: '▶' },
      { href: '/pc/music', label: '音楽管理', icon: '♪' },
    ],
  },
  {
    id: 'business',
    label: '企業・事業',
    icon: '社',
    items: [
      { href: '/pc/companies', label: '企業管理', icon: '社' },
      { href: '/pc/businesses', label: '事業管理', icon: '事' },
    ],
  },
  { href: '/pc/users', label: 'ユーザー管理', icon: '人' },
] as const;

const serviceLink = {
  href: '/pc/service-links',
  label: 'サービスリンク管理',
  icon: '↗',
} as const;

function isPathActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function activeGroupFor(pathname: string) {
  const group = navigation.find(
    (item) => 'items' in item && item.items.some((child) => isPathActive(pathname, child.href)),
  );
  return group && 'items' in group ? group.id : undefined;
}

export default function PortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [openGroup, setOpenGroup] = useState(() => activeGroupFor(pathname));

  useEffect(() => {
    const activeGroup = activeGroupFor(pathname);
    if (activeGroup) setOpenGroup(activeGroup);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 flex h-screen w-64 flex-col border-r border-slate-200 bg-white px-5 py-6">
        <Link href="/pc/dashboard" className="flex items-center gap-3 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
            H
          </span>
          <span className="font-semibold tracking-wide">HMS</span>
        </Link>

        <p className="mb-3 mt-10 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          メニュー
        </p>
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto">
          {navigation.map((item) => {
            if ('items' in item) {
              const isActive = item.items.some((child) => isPathActive(pathname, child.href));
              const isOpen = openGroup === item.id;
              const panelId = `sidebar-group-${item.id}`;

              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenGroup(isOpen ? undefined : item.id)}
                    className={`flex w-full min-w-0 items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${
                      isActive
                        ? 'bg-blue-50 font-medium text-blue-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="w-5 shrink-0 text-center">{item.icon}</span>
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    <span aria-hidden="true" className="shrink-0 text-xs">
                      {isOpen ? '⌄' : '›'}
                    </span>
                  </button>
                  {isOpen && (
                    <div id={panelId} className="mt-1 space-y-1 pl-3">
                      {item.items.map((child) => {
                        const childIsActive = isPathActive(pathname, child.href);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            aria-current={childIsActive ? 'page' : undefined}
                            className={`flex min-w-0 items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                              childIsActive
                                ? 'bg-blue-50 font-medium text-blue-700'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <span className="w-5 shrink-0 text-center">{child.icon}</span>
                            <span className="min-w-0 truncate">{child.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            const isActive = isPathActive(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                  isActive
                    ? 'bg-blue-50 font-medium text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="w-5 shrink-0 text-center">{item.icon}</span>
                <span className="min-w-0 truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-3 border-t border-slate-100 pt-3">
          <Link
            href={serviceLink.href}
            aria-current={isPathActive(pathname, serviceLink.href) ? 'page' : undefined}
            className={`flex min-w-0 items-center gap-3 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 ${
              isPathActive(pathname, serviceLink.href) ? 'ring-2 ring-blue-300 ring-offset-2' : ''
            }`}
          >
            <span className="w-5 shrink-0 text-center">{serviceLink.icon}</span>
            <span className="min-w-0 truncate">{serviceLink.label}</span>
          </Link>
        </div>

        <div className="mt-auto border-t border-slate-100 pt-4">
          <PasskeyRegistrationButton />
          <div className="mt-3">
          <LogoutButton redirectTo="/pc/login" />
          </div>
        </div>
      </aside>

      <div className="pl-64">
        <header className="flex h-16 items-center border-b border-slate-200 bg-white px-10">
          <span className="text-sm font-medium text-slate-500">
            PC版ポータル
          </span>
        </header>
        <main className="mx-auto max-w-6xl px-10 py-10">{children}</main>
      </div>
    </div>
  );
}
