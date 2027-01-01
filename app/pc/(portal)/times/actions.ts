'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

export type TimeCategoryGroupCode = 'advance' | 'condition' | 'leisure';

export interface TimeCategoryData {
  id: number;
  name: string;
  groupCode: TimeCategoryGroupCode;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

export interface TimeLogData {
  id: number;
  categoryId: number;
  logDate: string;
  minutes: number;
  seconds: number;
  memo: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

export interface DailyTimeSummaryData {
  logDate: string;
  totalSeconds: number;
  advanceSeconds: number;
  conditionSeconds: number;
  leisureSeconds: number;
}

type Result<T> = { value: T } | { error: string };
type DeleteResult = { success: true } | { error: string };
type TimeCategoryInput = Pick<TimeCategoryData, 'name' | 'groupCode'> & { version?: number };
type TimeLogInput = Pick<TimeLogData, 'categoryId' | 'logDate' | 'minutes'> & {
  seconds?: number;
  memo?: string;
  version?: number;
};

const VALID_GROUP_CODES = new Set<string>(['advance', 'condition', 'leisure']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function validId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function validNonNegativeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function validTimeCategory(input: unknown): input is TimeCategoryInput {
  return (
    isRecord(input) &&
    typeof input.name === 'string' &&
    input.name.trim().length > 0 &&
    typeof input.groupCode === 'string' &&
    VALID_GROUP_CODES.has(input.groupCode)
  );
}

function validTimeLog(input: unknown): input is TimeLogInput {
  return (
    isRecord(input) &&
    typeof input.categoryId === 'number' &&
    validId(input.categoryId) &&
    typeof input.logDate === 'string' &&
    validDate(input.logDate) &&
    validNonNegativeInt(input.minutes) &&
    (input.seconds === undefined || validNonNegativeInt(input.seconds)) &&
    (input.memo === undefined || typeof input.memo === 'string')
  );
}

async function apiError(response: Response, resource: string) {
  const body = await response.text();
  if (body) {
    try {
      const parsed: unknown = JSON.parse(body);
      if (isRecord(parsed)) {
        for (const key of ['detail', 'title', 'message']) {
          if (typeof parsed[key] === 'string') return parsed[key];
        }
      }
    } catch {
      return body;
    }
  }
  return `${resource}の操作に失敗しました (HTTP ${response.status})`;
}

export async function getTimeCategory(id: number): Promise<Result<TimeCategoryData>> {
  if (!validId(id)) return { error: 'カテゴリIDが不正です。' };
  const response = await bffFetch(`/time-categories/${id}`);
  return response.ok
    ? { value: (await response.json()) as TimeCategoryData }
    : { error: await apiError(response, '時間カテゴリ') };
}

export async function createTimeCategory(input: unknown): Promise<Result<TimeCategoryData>> {
  if (!validTimeCategory(input)) return { error: 'カテゴリ名と区分を確認してください。' };
  const response = await bffFetch('/time-categories', {
    method: 'POST',
    body: JSON.stringify({ name: input.name.trim(), groupCode: input.groupCode }),
  });
  if (!response.ok) return { error: await apiError(response, '時間カテゴリ') };
  const value = (await response.json()) as TimeCategoryData;
  revalidatePath('/pc/times');
  return { value };
}

export async function updateTimeCategory(id: number, input: unknown): Promise<Result<TimeCategoryData>> {
  if (!validId(id) || !validTimeCategory(input) || !isRecord(input) || !validNonNegativeInt(input.version)) {
    return { error: '入力内容を確認してください。' };
  }
  const response = await bffFetch(`/time-categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name: input.name.trim(), groupCode: input.groupCode, version: input.version }),
  });
  if (!response.ok) return { error: await apiError(response, '時間カテゴリ') };
  const value = (await response.json()) as TimeCategoryData;
  revalidatePath('/pc/times');
  return { value };
}

export async function deleteTimeCategory(id: number): Promise<DeleteResult> {
  if (!validId(id)) return { error: 'カテゴリIDが不正です。' };
  const response = await bffFetch(`/time-categories/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await apiError(response, '時間カテゴリ') };
  revalidatePath('/pc/times');
  return { success: true };
}

export async function getTimeLog(id: number): Promise<Result<TimeLogData>> {
  if (!validId(id)) return { error: '時間履歴IDが不正です。' };
  const response = await bffFetch(`/time-logs/${id}`);
  return response.ok
    ? { value: (await response.json()) as TimeLogData }
    : { error: await apiError(response, '時間履歴') };
}

export async function createTimeLog(input: unknown): Promise<Result<TimeLogData>> {
  if (!validTimeLog(input)) return { error: '入力内容を確認してください。' };
  const response = await bffFetch('/time-logs', {
    method: 'POST',
    body: JSON.stringify({
      categoryId: input.categoryId,
      logDate: input.logDate,
      minutes: input.minutes,
      ...(input.seconds !== undefined ? { seconds: input.seconds } : {}),
      ...(input.memo?.trim() ? { memo: input.memo.trim() } : {}),
    }),
  });
  if (!response.ok) return { error: await apiError(response, '時間履歴') };
  const value = (await response.json()) as TimeLogData;
  revalidatePath('/pc/times');
  return { value };
}

export async function updateTimeLog(id: number, input: unknown): Promise<Result<TimeLogData>> {
  if (!validId(id) || !validTimeLog(input) || !isRecord(input) || !validNonNegativeInt(input.version)) {
    return { error: '入力内容を確認してください。' };
  }
  const response = await bffFetch(`/time-logs/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      categoryId: input.categoryId,
      logDate: input.logDate,
      minutes: input.minutes,
      version: input.version,
      ...(input.seconds !== undefined ? { seconds: input.seconds } : {}),
      ...(input.memo?.trim() ? { memo: input.memo.trim() } : {}),
    }),
  });
  if (!response.ok) return { error: await apiError(response, '時間履歴') };
  const value = (await response.json()) as TimeLogData;
  revalidatePath('/pc/times');
  return { value };
}

export async function deleteTimeLog(id: number): Promise<DeleteResult> {
  if (!validId(id)) return { error: '時間履歴IDが不正です。' };
  const response = await bffFetch(`/time-logs/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await apiError(response, '時間履歴') };
  revalidatePath('/pc/times');
  return { success: true };
}

export async function getTimeLogDailySummary(input?: unknown): Promise<Result<DailyTimeSummaryData[]>> {
  const params = new URLSearchParams();
  if (input !== undefined) {
    if (!isRecord(input)) return { error: '期間指定を確認してください。' };
    const startDate = typeof input.startDate === 'string' ? input.startDate.trim() : '';
    const endDate = typeof input.endDate === 'string' ? input.endDate.trim() : '';
    if (startDate && !validDate(startDate)) return { error: '開始日の形式が不正です。' };
    if (endDate && !validDate(endDate)) return { error: '終了日の形式が不正です。' };
    if (startDate && endDate && startDate > endDate) {
      return { error: '開始日は終了日以前の日付を指定してください。' };
    }
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
  }
  const query = params.toString();
  const response = await bffFetch(`/time-logs/daily-summary${query ? `?${query}` : ''}`);
  if (!response.ok) return { error: await apiError(response, '日別集計') };
  const value = ((await response.json()) as DailyTimeSummaryData[] | null) ?? [];
  return { value };
}
