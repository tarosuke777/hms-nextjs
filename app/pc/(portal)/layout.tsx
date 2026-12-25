'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LogoutButton from '@/components/LogoutButton';
import PasskeyRegistrationButton from '@/components/PasskeyRegistrationButton';

const navigation = [
  { href: '/pc/dashboard', label: 'ダッシュボード', icon: '⌂' },
  { href: '/pc/tasks', label: 'タスク管理', icon: '✓' },
  { href: '/pc/diaries', label: '日報管理', icon: '日' },
  { href: '/pc/books', label: '本・書籍管理', icon: '本' },
  { href: '/pc/movies', label: '動画の管理', icon: '動画' },
  { href: '/pc/game-videos', label: 'ゲーム動画', icon: '▶' },
  { href: '/pc/music', label: '音楽管理', icon: '♪' },
  { href: '/pc/trainings', label: 'トレーニング管理', icon: '運' },
  { href: '/pc/activity-logs', label: '活動ログ', icon: '記' },
  { href: '/pc/coding-logs', label: 'コーディング履歴', icon: '⌨' },
  { href: '/pc/users', label: 'ユーザー管理', icon: '人' },
  { href: '/pc/companies', label: '企業管理', icon: '社' },
  { href: '/pc/businesses', label: '事業管理', icon: '事' },
  { href: '/pc/service-links', label: 'サービスリンク管理', icon: '↗' },
] as const;

export default function PortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 flex w-64 flex-col border-r border-slate-200 bg-white px-5 py-6">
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
          {navigation.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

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
                <span className="w-5 text-center">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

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
