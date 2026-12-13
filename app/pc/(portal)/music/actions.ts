'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

interface MusicResponse {
  id: number;
  name: string;
  artistId: number | null;
  link: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

type MusicResult = { music: MusicResponse } | { error: string };
type DeleteResult = { success: true } | { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

function isValidArtistId(value: unknown) {
  return value === undefined || (typeof value === 'number' && isValidId(value));
}

function isValidLink(value: unknown) {
  return value === undefined || (typeof value === 'string' && value.length <= 255);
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
  return `音楽の操作に失敗しました (HTTP ${response.status})`;
}

function isValidInput(input: unknown): input is Record<string, unknown> & {
  name: string;
} {
  return (
    isRecord(input) &&
    typeof input.name === 'string' &&
    input.name.trim().length >= 1 &&
    input.name.trim().length <= 50 &&
    isValidArtistId(input.artistId) &&
    isValidLink(input.link)
  );
}

export async function getMusic(id: number): Promise<MusicResult> {
  if (!isValidId(id)) return { error: '音楽IDが不正です。' };

  const response = await bffFetch(`/music/${id}`);
  if (!response.ok) return { error: await getApiError(response) };

  return { music: (await response.json()) as MusicResponse };
}

export async function createMusic(input: unknown): Promise<MusicResult> {
  if (!isValidInput(input)) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch('/music', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name.trim(),
      ...(input.artistId === undefined ? {} : { artistId: input.artistId }),
      ...(input.link === undefined ? {} : { link: input.link }),
    }),
  });
  if (!response.ok) return { error: await getApiError(response) };

  const music = (await response.json()) as MusicResponse;
  revalidatePath('/pc/music');
  return { music };
}

export async function updateMusic(
  id: number,
  input: unknown,
): Promise<MusicResult> {
  if (
    !isValidId(id) ||
    !isValidInput(input) ||
    typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0
  ) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch(`/music/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: input.name.trim(),
      version: input.version,
      ...(input.artistId === undefined ? {} : { artistId: input.artistId }),
      ...(input.link === undefined ? {} : { link: input.link }),
    }),
  });
  if (!response.ok) return { error: await getApiError(response) };

  const music = (await response.json()) as MusicResponse;
  revalidatePath('/pc/music');
  return { music };
}

export async function deleteMusic(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: '音楽IDが不正です。' };

  const response = await bffFetch(`/music/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response) };

  revalidatePath('/pc/music');
  return { success: true };
}
