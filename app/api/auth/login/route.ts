import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { bffFetch } from '@/lib/bff-client';

export async function POST(request: Request) {
  const body = await request.json();

  const res = await bffFetch('/auth/login', {
  method: 'POST',
    // headers: { 'Content-Type': 'application/json' },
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
  cookieStore.set('refresh_token', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });

  return NextResponse.json({ success: true });
}