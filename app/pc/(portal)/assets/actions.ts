'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

export type AssetItemCategory = 'SAVING' | 'INVESTMENT';

export interface AssetItemData {
  id: number;
  category: AssetItemCategory;
  name: string;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

export interface MonthlyAssetLogData {
  id: number;
  assetItemId: number;
  targetMonth: string;
  evaluationAmount: number;
  memo: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

export interface MonthlyAssetSummaryData {
  targetMonth: string;
  totalAmount: number;
  savingAmount: number;
  investmentAmount: number;
}

type Result<T> = { value: T } | { error: string };
type DeleteResult = { success: true } | { error: string };
type AssetItemInput = Pick<AssetItemData, 'category' | 'name'> & {
  note?: string;
  version?: number;
};
type MonthlyAssetLogInput = Pick<
  MonthlyAssetLogData,
  'assetItemId' | 'targetMonth' | 'evaluationAmount'
> & {
  memo?: string;
  version?: number;
};

const VALID_CATEGORIES = new Set<string>(['SAVING', 'INVESTMENT']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function validId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

function validTargetMonth(value: string) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function validNonNegativeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function validInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

function validAssetItem(input: unknown): input is AssetItemInput {
  return (
    isRecord(input) &&
    typeof input.name === 'string' &&
    input.name.trim().length > 0 &&
    typeof input.category === 'string' &&
    VALID_CATEGORIES.has(input.category) &&
    (input.note === undefined || typeof input.note === 'string')
  );
}

function validMonthlyAssetLog(input: unknown): input is MonthlyAssetLogInput {
  return (
    isRecord(input) &&
    typeof input.assetItemId === 'number' &&
    validId(input.assetItemId) &&
    typeof input.targetMonth === 'string' &&
    validTargetMonth(input.targetMonth) &&
    validInt(input.evaluationAmount) &&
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

export async function getAssetItem(id: number): Promise<Result<AssetItemData>> {
  if (!validId(id)) return { error: '資産項目IDが不正です。' };
  const response = await bffFetch(`/asset-items/${id}`);
  return response.ok
    ? { value: (await response.json()) as AssetItemData }
    : { error: await apiError(response, '資産項目') };
}

export async function createAssetItem(input: unknown): Promise<Result<AssetItemData>> {
  if (!validAssetItem(input)) return { error: '資産項目名と区分を確認してください。' };
  const response = await bffFetch('/asset-items', {
    method: 'POST',
    body: JSON.stringify({
      category: input.category,
      name: input.name.trim(),
      ...(input.note?.trim() ? { note: input.note.trim() } : {}),
    }),
  });
  if (!response.ok) return { error: await apiError(response, '資産項目') };
  const value = (await response.json()) as AssetItemData;
  revalidatePath('/pc/assets');
  return { value };
}

export async function updateAssetItem(id: number, input: unknown): Promise<Result<AssetItemData>> {
  if (
    !validId(id) ||
    !validAssetItem(input) ||
    !isRecord(input) ||
    !validNonNegativeInt(input.version)
  ) {
    return { error: '入力内容を確認してください。' };
  }
  const response = await bffFetch(`/asset-items/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      category: input.category,
      name: input.name.trim(),
      version: input.version,
      ...(input.note?.trim() ? { note: input.note.trim() } : {}),
    }),
  });
  if (!response.ok) return { error: await apiError(response, '資産項目') };
  const value = (await response.json()) as AssetItemData;
  revalidatePath('/pc/assets');
  return { value };
}

export async function deleteAssetItem(id: number): Promise<DeleteResult> {
  if (!validId(id)) return { error: '資産項目IDが不正です。' };
  const response = await bffFetch(`/asset-items/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await apiError(response, '資産項目') };
  revalidatePath('/pc/assets');
  return { success: true };
}

export async function listMonthlyAssetLogs(
  targetMonth?: string,
): Promise<Result<MonthlyAssetLogData[]>> {
  const params = new URLSearchParams();
  if (targetMonth !== undefined && targetMonth.trim() !== '') {
    const trimmed = targetMonth.trim();
    if (!validTargetMonth(trimmed)) return { error: '対象月の形式が不正です。' };
    params.set('targetMonth', trimmed);
  }
  const query = params.toString();
  const response = await bffFetch(`/monthly-asset-logs${query ? `?${query}` : ''}`);
  if (!response.ok) return { error: await apiError(response, '月次資産ログ') };
  const value = ((await response.json()) as MonthlyAssetLogData[] | null) ?? [];
  return { value };
}

export async function getMonthlyAssetLog(id: number): Promise<Result<MonthlyAssetLogData>> {
  if (!validId(id)) return { error: '月次資産ログIDが不正です。' };
  const response = await bffFetch(`/monthly-asset-logs/${id}`);
  return response.ok
    ? { value: (await response.json()) as MonthlyAssetLogData }
    : { error: await apiError(response, '月次資産ログ') };
}

export async function createMonthlyAssetLog(
  input: unknown,
): Promise<Result<MonthlyAssetLogData>> {
  if (!validMonthlyAssetLog(input)) return { error: '入力内容を確認してください。' };
  const response = await bffFetch('/monthly-asset-logs', {
    method: 'POST',
    body: JSON.stringify({
      assetItemId: input.assetItemId,
      targetMonth: input.targetMonth,
      evaluationAmount: input.evaluationAmount,
      ...(input.memo?.trim() ? { memo: input.memo.trim() } : {}),
    }),
  });
  if (!response.ok) return { error: await apiError(response, '月次資産ログ') };
  const value = (await response.json()) as MonthlyAssetLogData;
  revalidatePath('/pc/assets');
  return { value };
}

export async function updateMonthlyAssetLog(
  id: number,
  input: unknown,
): Promise<Result<MonthlyAssetLogData>> {
  if (
    !validId(id) ||
    !validMonthlyAssetLog(input) ||
    !isRecord(input) ||
    !validNonNegativeInt(input.version)
  ) {
    return { error: '入力内容を確認してください。' };
  }
  const response = await bffFetch(`/monthly-asset-logs/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      assetItemId: input.assetItemId,
      targetMonth: input.targetMonth,
      evaluationAmount: input.evaluationAmount,
      version: input.version,
      ...(input.memo?.trim() ? { memo: input.memo.trim() } : {}),
    }),
  });
  if (!response.ok) return { error: await apiError(response, '月次資産ログ') };
  const value = (await response.json()) as MonthlyAssetLogData;
  revalidatePath('/pc/assets');
  return { value };
}

export async function deleteMonthlyAssetLog(id: number): Promise<DeleteResult> {
  if (!validId(id)) return { error: '月次資産ログIDが不正です。' };
  const response = await bffFetch(`/monthly-asset-logs/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await apiError(response, '月次資産ログ') };
  revalidatePath('/pc/assets');
  return { success: true };
}

export async function getMonthlyAssetLogSummary(
  input?: unknown,
): Promise<Result<MonthlyAssetSummaryData[]>> {
  const params = new URLSearchParams();
  if (input !== undefined) {
    if (!isRecord(input)) return { error: '期間指定を確認してください。' };
    const startMonth = typeof input.startMonth === 'string' ? input.startMonth.trim() : '';
    const endMonth = typeof input.endMonth === 'string' ? input.endMonth.trim() : '';
    if (startMonth && !validTargetMonth(startMonth)) {
      return { error: '開始月の形式が不正です。' };
    }
    if (endMonth && !validTargetMonth(endMonth)) {
      return { error: '終了月の形式が不正です。' };
    }
    if (startMonth && endMonth && startMonth > endMonth) {
      return { error: '開始月は終了月以前の月を指定してください。' };
    }
    if (startMonth) params.set('startMonth', startMonth);
    if (endMonth) params.set('endMonth', endMonth);
  }
  const query = params.toString();
  const response = await bffFetch(`/monthly-asset-logs/monthly-summary${query ? `?${query}` : ''}`);
  if (!response.ok) return { error: await apiError(response, '月次集計') };
  const value = ((await response.json()) as MonthlyAssetSummaryData[] | null) ?? [];
  return { value };
}
