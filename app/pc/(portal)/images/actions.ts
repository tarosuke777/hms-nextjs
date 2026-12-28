'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

type ImageInput = { fileName: string; genre: string; name: string };
type ImageUpdate = { genre: string; name: string; version: number };
type ImageRecord = {
  id: number;
  fileName: string;
  genre: string | null;
  name: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
};
type ActionResult = { image: ImageRecord } | { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function validId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

function validImageInput(value: unknown): value is ImageInput {
  return isRecord(value) && typeof value.fileName === 'string' &&
    value.fileName.trim().length > 0 && value.fileName.trim().length <= 255 &&
    typeof value.genre === 'string' && typeof value.name === 'string';
}

function validUpdate(value: unknown): value is ImageUpdate {
  return isRecord(value) && typeof value.genre === 'string' &&
    typeof value.name === 'string' && typeof value.version === 'number' &&
    Number.isSafeInteger(value.version) && value.version >= 0;
}

async function apiError(response: Response) {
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
  return `画像の操作に失敗しました (HTTP ${response.status})`;
}

export async function createImage(input: unknown): Promise<ActionResult> {
  if (!validImageInput(input)) return { error: 'ファイル名を確認してください。' };
  const response = await bffFetch('/images', {
    method: 'POST',
    body: JSON.stringify({ fileName: input.fileName.trim(), genre: input.genre.trim(), name: input.name.trim() }),
  });
  if (!response.ok) return { error: await apiError(response) };
  const image = (await response.json()) as ImageRecord;
  revalidatePath('/pc/images');
  return { image };
}

export async function updateImage(id: number, input: unknown): Promise<ActionResult> {
  if (!validId(id) || !validUpdate(input)) return { error: '画像情報を確認してください。' };
  const response = await bffFetch(`/images/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ genre: input.genre.trim(), name: input.name.trim(), version: input.version }),
  });
  if (!response.ok) return { error: await apiError(response) };
  const image = (await response.json()) as ImageRecord;
  revalidatePath('/pc/images');
  return { image };
}

export async function deleteImage(id: number): Promise<{ error: string } | { success: true }> {
  if (!validId(id)) return { error: '画像IDが正しくありません。' };
  const response = await bffFetch(`/images/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await apiError(response) };
  revalidatePath('/pc/images');
  return { success: true };
}
