// app/page.tsx
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { SESSION_COOKIE } from '@/lib/session-store';

export default async function RootPage() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE);

  // 既にログイン済みのトークンがあればダッシュボードへ、無ければログイン画面へ
  if (sessionId) {
    redirect('/dashboard');
  } else {
    redirect('/login');
  }
}
