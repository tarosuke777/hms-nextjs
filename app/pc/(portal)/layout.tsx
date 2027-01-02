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
      { href: '/pc/meals', label: '食事管理', icon: '食' },
      { href: '/pc/times', label: '時間管理', icon: '時' },
      { href: '/pc/assets', label: '資産管理', icon: '¥' },
      { href: '/pc/memory-notes', label: 'メモリノート管理', icon: 'メ' },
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
  const [collapsed, setCollapsed] = useState(true);
  const [flyoutGroup, setFlyoutGroup] = useState<string | undefined>();

  useEffect(() => {
    const activeGroup = activeGroupFor(pathname);
    if (activeGroup) setOpenGroup(activeGroup);
    setCollapsed(true);
    setFlyoutGroup(undefined);
  }, [pathname]);

  useEffect(() => {
    if (collapsed) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (!(event.target as HTMLElement).closest('aside')) {
        setCollapsed(true);
        setFlyoutGroup(undefined);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [collapsed]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside
        onMouseEnter={() => {
          setCollapsed(false);
          setFlyoutGroup(undefined);
        }}
        onMouseLeave={() => {
          setCollapsed(true);
          setFlyoutGroup(undefined);
        }}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('a, button')) return;
          setCollapsed((value) => !value);
          setFlyoutGroup(undefined);
        }}
        className={`fixed inset-y-0 left-0 z-40 flex h-screen flex-col border-r border-slate-200 bg-white py-4 transition-[width,padding] duration-300 ease-in-out ${collapsed ? 'w-16 px-2' : 'w-64 px-5'}`}
      >
        <Link href="/pc/dashboard" className="flex items-center gap-3 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
            H
          </span>
          {!collapsed && <span className="font-semibold tracking-wide">HMS</span>}
        </Link>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto">
          {navigation.map((item) => {
            if ('items' in item) {
              const isActive = item.items.some((child) => isPathActive(pathname, child.href));
              const isOpen = openGroup === item.id;
              const panelId = `sidebar-group-${item.id}`;

              return (
                <div key={item.id} className="relative" onMouseEnter={() => collapsed && setFlyoutGroup(item.id)} onMouseLeave={() => collapsed && setFlyoutGroup(undefined)}>
                  <button
                    type="button"
                    aria-expanded={collapsed ? flyoutGroup === item.id : isOpen}
                    aria-controls={panelId}
                    title={collapsed ? item.label : undefined}
                    onClick={() => {
                      if (collapsed) {
                        setCollapsed(false);
                        setFlyoutGroup(undefined);
                        setOpenGroup(item.id);
                        return;
                      }
                      setOpenGroup(isOpen ? undefined : item.id);
                    }}
                    className={`flex w-full min-w-0 items-center gap-3 rounded-lg ${collapsed ? 'justify-center px-2' : 'px-3'} py-2.5 text-left text-sm transition ${
                      isActive
                        ? 'bg-blue-50 font-medium text-blue-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="w-5 shrink-0 text-center">{item.icon}</span>
                    {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
                    {!collapsed && <span aria-hidden="true" className="shrink-0 text-xs">
                      {isOpen ? '⌄' : '›'}
                    </span>}
                  </button>
                  {((collapsed && flyoutGroup === item.id) || (!collapsed && isOpen)) && (
                    <div id={panelId} className={`${collapsed ? 'absolute left-full top-0 z-50 ml-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg' : 'mt-1 space-y-1 pl-3'}`}>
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
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 rounded-lg ${collapsed ? 'justify-center px-2' : 'px-3'} py-2.5 text-sm transition ${
                  isActive
                    ? 'bg-blue-50 font-medium text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="w-5 shrink-0 text-center">{item.icon}</span>
                {!collapsed && <span className="min-w-0 truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="mt-3 border-t border-slate-100 pt-3">
          <Link
            href={serviceLink.href}
            aria-current={isPathActive(pathname, serviceLink.href) ? 'page' : undefined}
            title={collapsed ? serviceLink.label : undefined}
            className={`flex min-w-0 items-center gap-3 rounded-lg bg-blue-600 ${collapsed ? 'justify-center px-2' : 'px-3'} py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 ${
              isPathActive(pathname, serviceLink.href) ? 'ring-2 ring-blue-300 ring-offset-2' : ''
            }`}
          >
            <span className="w-5 shrink-0 text-center">{serviceLink.icon}</span>
            {!collapsed && <span className="min-w-0 truncate">{serviceLink.label}</span>}
          </Link>
        </div>

        <div className="mt-auto border-t border-slate-100 pt-4">
          {!collapsed && <PasskeyRegistrationButton />}
          {!collapsed && <div className="mt-3">
          <LogoutButton redirectTo="/pc/login" />
          </div>}
        </div>
      </aside>

      <div className={`transition-[padding] duration-300 ease-in-out ${collapsed ? 'pl-16' : 'pl-64'}`}>
        <header className="flex h-16 items-center border-b border-slate-200 bg-white px-10">
          <span className="text-sm font-medium text-slate-500">
            PC版ポータル
          </span>
        </header>
        <main className="w-full px-6 py-8 2xl:px-10">{children}</main>
      </div>
    </div>
  );
}
