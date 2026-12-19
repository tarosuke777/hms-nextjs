import { NextResponse } from 'next/server';
import { bffFetch } from '@/lib/bff-client';

export async function POST() {
  const res = await bffFetch('/auth/passkeys/authentication/options', {
    method: 'POST',
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: 'パスキー認証の開始に失敗しました' },
      { status: res.status },
    );
  }

  return NextResponse.json(await res.json());
}
