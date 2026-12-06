'use client';

import { useRouter } from 'next/navigation';

export default function LogoutButton({
  redirectTo = '/login',
}: {
  redirectTo?: string;
}) {
  const router = useRouter();

  const handleLogout = async () => {
    // Next.js のログアウト API (Cookie削除) を実行
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push(redirectTo);
    router.refresh();
  };

  return (
    <button
      onClick={handleLogout}
      className="text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition"
    >
      ログアウト
    </button>
  );
}