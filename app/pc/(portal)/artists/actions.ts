'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

interface ArtistResponse {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

type ArtistResult = { artist: ArtistResponse } | { error: string };
type DeleteResult = { success: true } | { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function getApiError(response: Response) {
  const body = await response.text();
  if (body) {
    try {
      const error: unknown = JSON.parse(body);
      if (isRecord(error)) {
        for (const key of ['detail', 'title', 'message']) {
          if (typeof error[key] === 'string') return error[key];
        }
      }
    } catch {
      return body;
    }
  }
  return `アーティストの操作に失敗しました (HTTP ${response.status})`;
}

function isValidId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

export async function getArtist(id: number): Promise<ArtistResult> {
  if (!isValidId(id)) return { error: 'アーティストIDが不正です。' };

  const response = await bffFetch(`/artists/${id}`);
  if (!response.ok) return { error: await getApiError(response) };

  return { artist: (await response.json()) as ArtistResponse };
}

export async function createArtist(input: unknown): Promise<ArtistResult> {
  if (
    !isRecord(input) ||
    typeof input.name !== 'string' ||
    input.name.trim().length < 1 ||
    input.name.trim().length > 50
  ) {
    return { error: 'アーティスト名は1〜50文字で入力してください。' };
  }

  const response = await bffFetch('/artists', {
    method: 'POST',
    body: JSON.stringify({ name: input.name.trim() }),
  });
  if (!response.ok) return { error: await getApiError(response) };

  const artist = (await response.json()) as ArtistResponse;
  revalidatePath('/pc/music');
  return { artist };
}

export async function updateArtist(
  id: number,
  input: unknown,
): Promise<ArtistResult> {
  if (
    !isValidId(id) ||
    !isRecord(input) ||
    typeof input.name !== 'string' ||
    input.name.trim().length < 1 ||
    input.name.trim().length > 50 ||
    typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0
  ) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch(`/artists/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: input.name.trim(),
      version: input.version,
    }),
  });
  if (!response.ok) return { error: await getApiError(response) };

  const artist = (await response.json()) as ArtistResponse;
  revalidatePath('/pc/music');
  return { artist };
}

export async function deleteArtist(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: 'アーティストIDが不正です。' };

  const response = await bffFetch(`/artists/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response) };

  revalidatePath('/pc/music');
  return { success: true };
}
