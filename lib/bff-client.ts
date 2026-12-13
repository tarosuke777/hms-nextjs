import { cookies } from 'next/headers';

const API_BASE_URL = process.env.HMS_SPRING_BOOT_URL || 'https://api.hms.home.arpa/api';

export async function bffFetch(endpoint: string, options: RequestInit = {}) {
  const cookieStore = await cookies();
  const token = cookieStore.get('access_token')?.value;

  return fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
}