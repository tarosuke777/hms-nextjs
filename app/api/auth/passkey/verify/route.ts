import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { bffFetch } from '@/lib/bff-client';

export async function POST(request: Request) {
  const body = await request.json();
  const res = await bffFetch('/auth/passkeys/authentication/verify', {
    method: 'POST',
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: 'パスキー認証に失敗しました' },
      { status: res.status },
    );
  }

  const { accessToken, refreshToken } = await res.json();
  const cookieStore = await cookies();

  cookieStore.set('access_token', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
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
