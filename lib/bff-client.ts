import { cookies } from 'next/headers';
import { getSession, SESSION_COOKIE } from '@/lib/session-store';

const API_BASE_URL = process.env.HMS_SPRING_BOOT_URL || 'https://api.hms.home.arpa/api';

export async function bffFetch(endpoint: string, options: RequestInit = {}) {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE)?.value;
  const session = sessionId ? await getSession(sessionId) : null;
  const token = session?.accessToken;

  return fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
}
