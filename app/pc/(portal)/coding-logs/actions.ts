'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';
import type { CodingLogData } from './CodingLogManagement';

type CodingLogInput = { problemUrl: string; solvedDate: string; memo?: string; version?: number };
type CodingLogResult = { codingLog: CodingLogData } | { error: string };
type DeleteResult = { success: true } | { error: string };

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

function isValidInput(input: unknown): input is CodingLogInput {
  return (
    isRecord(input) &&
    typeof input.problemUrl === 'string' &&
    input.problemUrl.length > 0 &&
    input.problemUrl.length <= 2048 &&
    typeof input.solvedDate === 'string' &&
    isValidDate(input.solvedDate) &&
    (input.memo === undefined || (typeof input.memo === 'string' && input.memo.length <= 2000))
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
  return `Coding Log の操作に失敗しました (HTTP ${response.status})`;
}

export async function getCodingLog(id: number): Promise<CodingLogResult> {
  if (!isValidId(id)) return { error: 'Coding Log ID が不正です。' };
  const response = await bffFetch(`/coding-logs/${id}`);
  if (!response.ok) return { error: await getApiError(response) };
  return { codingLog: (await response.json()) as CodingLogData };
}

export async function createCodingLog(input: unknown): Promise<CodingLogResult> {
  if (!isValidInput(input)) return { error: '入力内容を確認してください。' };
  const response = await bffFetch('/coding-logs', {
    method: 'POST',
    body: JSON.stringify({ problemUrl: input.problemUrl, solvedDate: input.solvedDate, ...(input.memo === undefined ? {} : { memo: input.memo }) }),
  });
  if (!response.ok) return { error: await getApiError(response) };
  const codingLog = (await response.json()) as CodingLogData;
  revalidatePath('/pc/coding-logs');
  return { codingLog };
}

export async function updateCodingLog(id: number, input: unknown): Promise<CodingLogResult> {
  if (
    !isValidId(id) || !isValidInput(input) || typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) || input.version < 0
  ) return { error: '入力内容を確認してください。' };

  const response = await bffFetch(`/coding-logs/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ problemUrl: input.problemUrl, solvedDate: input.solvedDate, version: input.version, ...(input.memo === undefined ? {} : { memo: input.memo }) }),
  });
  if (!response.ok) return { error: await getApiError(response) };
  const codingLog = (await response.json()) as CodingLogData;
  revalidatePath('/pc/coding-logs');
  return { codingLog };
}

export async function deleteCodingLog(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: 'Coding Log ID が不正です。' };
  const response = await bffFetch(`/coding-logs/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response) };
  revalidatePath('/pc/coding-logs');
  return { success: true };
}
