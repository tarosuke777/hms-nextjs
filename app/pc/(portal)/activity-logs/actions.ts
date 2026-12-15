'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';
import type {
  ActivityLogData,
  ActivityLogTargetType,
} from './ActivityLogManagement';

type ActivityLogInput = {
  activityDate: string;
  targetType: string;
  targetId: number;
  memo?: string;
  version?: number;
};

type ActivityLogResult = { activityLog: ActivityLogData } | { error: string };
type DeleteResult = { success: true } | { error: string };

export interface GameVideoPreviewData {
  id: number;
  title: string;
  name: string | null;
  fileName: string;
  videoUrl: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function isTargetType(value: unknown): value is ActivityLogTargetType['code'] {
  return value === 'BOOK' || value === 'VIDEO' || value === 'GAME_VIDEO';
}

function isValidInput(input: unknown): input is ActivityLogInput {
  return (
    isRecord(input) &&
    typeof input.activityDate === 'string' &&
    isValidDate(input.activityDate) &&
    isTargetType(input.targetType) &&
    typeof input.targetId === 'number' &&
    isValidId(input.targetId) &&
    (input.memo === undefined ||
      (typeof input.memo === 'string' && input.memo.length <= 2000))
  );
}

async function getApiError(response: Response, resource: string) {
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
  return `${resource}の操作に失敗しました (HTTP ${response.status})`;
}

export async function getActivityLog(id: number): Promise<ActivityLogResult> {
  if (!isValidId(id)) return { error: '活動ログIDが不正です。' };

  const response = await bffFetch(`/activity-logs/${id}`);
  if (!response.ok) {
    return { error: await getApiError(response, '活動ログ') };
  }

  return { activityLog: (await response.json()) as ActivityLogData };
}

export async function getGameVideoPreview(
  id: number,
): Promise<{ gameVideo: GameVideoPreviewData } | { error: string }> {
  if (!isValidId(id)) return { error: 'ゲーム動画IDが不正です。' };

  const response = await bffFetch(`/game-videos/${id}`);
  if (!response.ok) {
    return { error: await getApiError(response, 'ゲーム動画') };
  }

  return { gameVideo: (await response.json()) as GameVideoPreviewData };
}

export async function createActivityLog(
  input: unknown,
): Promise<ActivityLogResult> {
  if (!isValidInput(input)) return { error: '入力内容を確認してください。' };

  const response = await bffFetch('/activity-logs', {
    method: 'POST',
    body: JSON.stringify({
      activityDate: input.activityDate,
      targetType: input.targetType,
      targetId: input.targetId,
      ...(input.memo === undefined ? {} : { memo: input.memo }),
    }),
  });
  if (!response.ok) {
    return { error: await getApiError(response, '活動ログ') };
  }

  const activityLog = (await response.json()) as ActivityLogData;
  revalidatePath('/pc/activity-logs');
  return { activityLog };
}

export async function updateActivityLog(
  id: number,
  input: unknown,
): Promise<ActivityLogResult> {
  if (
    !isValidId(id) ||
    !isValidInput(input) ||
    typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0
  ) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch(`/activity-logs/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      activityDate: input.activityDate,
      targetType: input.targetType,
      targetId: input.targetId,
      version: input.version,
      ...(input.memo === undefined ? {} : { memo: input.memo }),
    }),
  });
  if (!response.ok) {
    return { error: await getApiError(response, '活動ログ') };
  }

  const activityLog = (await response.json()) as ActivityLogData;
  revalidatePath('/pc/activity-logs');
  return { activityLog };
}

export async function deleteActivityLog(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: '活動ログIDが不正です。' };

  const response = await bffFetch(`/activity-logs/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    return { error: await getApiError(response, '活動ログ') };
  }

  revalidatePath('/pc/activity-logs');
  return { success: true };
}
