import { NextResponse } from 'next/server';
import { bffFetch } from '@/lib/bff-client';
import { createSession, SESSION_COOKIE, SESSION_TTL_SECONDS } from '@/lib/session-store';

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
  if (typeof accessToken !== 'string' || typeof refreshToken !== 'string') {
    return NextResponse.json({ error: '認証応答が不正です' }, { status: 502 });
  }
  const sessionId = await createSession({ accessToken, refreshToken });
  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });

  return response;
}
