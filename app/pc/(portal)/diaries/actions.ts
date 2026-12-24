'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';
import type { DiaryData } from './DiaryManagement';

type DiaryInput = {
  diaryDate: string;
  todoPlan: string;
  todoActual: string;
  funPlan?: number;
  funActual?: number;
  commentPlan: string;
  commentActual: string;
  version?: number;
};
type DiaryResult = { diary: DiaryData } | { error: string };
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

function isValidInput(input: unknown): input is DiaryInput {
  return isRecord(input) &&
    typeof input.diaryDate === 'string' && isValidDate(input.diaryDate) &&
    typeof input.todoPlan === 'string' && typeof input.todoActual === 'string' &&
    typeof input.commentPlan === 'string' && typeof input.commentActual === 'string' &&
    (input.funPlan === undefined || (typeof input.funPlan === 'number' && Number.isSafeInteger(input.funPlan))) &&
    (input.funActual === undefined || (typeof input.funActual === 'number' && Number.isSafeInteger(input.funActual)));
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
  return `日報の操作に失敗しました (HTTP ${response.status})`;
}

export async function getDiary(id: number): Promise<DiaryResult> {
  if (!isValidId(id)) return { error: '日報IDが不正です。' };
  const response = await bffFetch(`/diaries/${id}`);
  if (!response.ok) return { error: await getApiError(response) };
  return { diary: (await response.json()) as DiaryData };
}

export async function createDiary(input: unknown): Promise<DiaryResult> {
  if (!isValidInput(input)) return { error: '入力内容を確認してください。' };
  const response = await bffFetch('/diaries', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  if (!response.ok) return { error: await getApiError(response) };
  const diary = (await response.json()) as DiaryData;
  revalidatePath('/pc/diaries');
  return { diary };
}

export async function updateDiary(id: number, input: unknown): Promise<DiaryResult> {
  if (!isValidId(id) || !isValidInput(input) || typeof input.version !== 'number' || !Number.isSafeInteger(input.version) || input.version < 0) {
    return { error: '入力内容を確認してください。' };
  }
  const response = await bffFetch(`/diaries/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ ...input, version: input.version }),
  });
  if (!response.ok) return { error: await getApiError(response) };
  const diary = (await response.json()) as DiaryData;
  revalidatePath('/pc/diaries');
  return { diary };
}

export async function deleteDiary(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: '日報IDが不正です。' };
  const response = await bffFetch(`/diaries/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response) };
  revalidatePath('/pc/diaries');
  return { success: true };
}
