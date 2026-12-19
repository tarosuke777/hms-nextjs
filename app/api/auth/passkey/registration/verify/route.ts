import { NextResponse } from 'next/server';
import { bffFetch } from '@/lib/bff-client';

export async function POST(request: Request) {
  const body = await request.json();
  const res = await bffFetch('/auth/passkeys/registration/verify', {
    method: 'POST',
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: 'パスキー登録に失敗しました' },
      { status: res.status },
    );
  }

  return NextResponse.json(await res.json(), { status: res.status });
}
