import 'server-only';

import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { GlideClient, TimeUnit } from '@valkey/valkey-glide';

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const SESSION_COOKIE = 'session_id';
const SESSION_KEY_PREFIX = 'hms:bff:session:';

type SessionTokens = { accessToken: string; refreshToken: string };

let clientPromise: Promise<GlideClient> | undefined;

async function getClient() {
  if (!clientPromise) {
    clientPromise = (async () => {
      const address = process.env.SESSION_STORE_ADDR ?? '127.0.0.1:6379';
      const separator = address.lastIndexOf(':');
      if (separator < 1) throw new Error('SESSION_STORE_ADDR must be host:port');
      const passwordFile = process.env.SESSION_STORE_PASSWORD_FILE;
      const password = passwordFile ? (await readFile(passwordFile, 'utf8')).trim() : undefined;
      return GlideClient.createClient({
        addresses: [{ host: address.slice(0, separator), port: Number(address.slice(separator + 1)) }],
        ...(password ? { credentials: { username: 'default', password } } : {}),
      });
    })();
  }
  return clientPromise;
}

export async function createSession(tokens: SessionTokens) {
  const sessionId = randomUUID();
  const client = await getClient();
  await client.set(`${SESSION_KEY_PREFIX}${sessionId}`, JSON.stringify(tokens), {
    expiry: { type: TimeUnit.Seconds, count: SESSION_TTL_SECONDS },
  });
  return sessionId;
}

export async function getSession(sessionId: string): Promise<SessionTokens | null> {
  const value = await (await getClient()).get(`${SESSION_KEY_PREFIX}${sessionId}`);
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(String(value));
    if (
      typeof parsed === 'object' && parsed !== null &&
      typeof (parsed as SessionTokens).accessToken === 'string' &&
      typeof (parsed as SessionTokens).refreshToken === 'string'
    ) return parsed as SessionTokens;
  } catch {
    // Treat malformed session data as an expired session.
  }
  return null;
}

export async function deleteSession(sessionId: string) {
  await (await getClient()).del([`${SESSION_KEY_PREFIX}${sessionId}`]);
}

export { SESSION_COOKIE, SESSION_TTL_SECONDS };
