import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  const cookieStore = await cookies();
  
  // Cookie から access_token を削除
  cookieStore.delete('access_token');
  cookieStore.delete('refresh_token');
  
  return NextResponse.json({ success: true });
}