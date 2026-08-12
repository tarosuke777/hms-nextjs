import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  const body = await request.json();

  // SpringBootのAPIへ転送
  const res = await fetch('https://hms.home.arpa/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    return NextResponse.json({ error: '認証失敗' }, { status: 401 });
  }

  const { accessToken, refreshToken } = await res.json();
  const cookieStore = await cookies();

  // HttpOnly Cookie に保存 (JavaScriptからの盗掘を防止)
  cookieStore.set('access_token', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 個人利用向けに長め（30日）に設定可
  });

  return NextResponse.json({ success: true });
}