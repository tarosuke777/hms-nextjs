// app/page.tsx
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

export default async function RootPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('access_token');

  // 既にログイン済みのトークンがあればダッシュボードへ、無ければログイン画面へ
  if (token) {
    redirect('/dashboard');
  } else {
    redirect('/login');
  }
}