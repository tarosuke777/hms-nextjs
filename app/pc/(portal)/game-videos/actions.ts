'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

type GameVideoInput = { title: string; name: string; version: number };
type GameVideoData = {
  id: number;
  title: string;
  name: string | null;
  version: number;
};
type UpdateResult = { gameVideo: GameVideoData } | { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

function isValidInput(input: unknown): input is GameVideoInput {
  return (
    isRecord(input) &&
    typeof input.title === 'string' &&
    input.title.trim().length >= 1 &&
    input.title.trim().length <= 255 &&
    typeof input.name === 'string' &&
    input.name.length <= 255 &&
    typeof input.version === 'number' &&
    Number.isSafeInteger(input.version) &&
    input.version >= 0
  );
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
  return `ゲーム動画の更新に失敗しました (HTTP ${response.status})`;
}

export async function updateGameVideo(
  id: number,
  input: unknown,
): Promise<UpdateResult> {
  if (!isValidId(id) || !isValidInput(input)) {
    return { error: 'タイトルと動画名を確認してください。' };
  }

  const response = await bffFetch(`/game-videos/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      title: input.title.trim(),
      name: input.name.trim(),
      version: input.version,
    }),
  });
  if (!response.ok) return { error: await getApiError(response) };

  const gameVideo = (await response.json()) as GameVideoData;
  revalidatePath('/pc/game-videos');
  revalidatePath('/game-videos');
  return { gameVideo };
}
