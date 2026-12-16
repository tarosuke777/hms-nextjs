'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

export interface CompanyResponse {
  id: number;
  name: string;
  note: string | null;
  jobApplicationHistory: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

type CompanyResult =
  | { company: CompanyResponse }
  | { error: string };
type DeleteResult = { success: true } | { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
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
  return `企業の操作に失敗しました (HTTP ${response.status})`;
}

export async function getCompany(id: number): Promise<CompanyResult> {
  if (!isValidId(id)) return { error: '企業IDが不正です。' };

  const response = await bffFetch(`/companies/${id}`);
  if (!response.ok) return { error: await getApiError(response) };

  return { company: (await response.json()) as CompanyResponse };
}

export async function createCompany(input: unknown): Promise<CompanyResult> {
  if (
    !isRecord(input) ||
    typeof input.name !== 'string' ||
    input.name.trim().length < 1 ||
    input.name.trim().length > 255 ||
    (input.note !== undefined && typeof input.note !== 'string') ||
    (input.jobApplicationHistory !== undefined &&
      typeof input.jobApplicationHistory !== 'string')
  ) {
    return { error: '企業名は1〜255文字で入力してください。' };
  }

  const response = await bffFetch('/companies', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name.trim(),
      ...(input.note !== undefined ? { note: input.note } : {}),
      ...(input.jobApplicationHistory !== undefined
        ? { jobApplicationHistory: input.jobApplicationHistory }
        : {}),
    }),
  });
  if (!response.ok) return { error: await getApiError(response) };

  const company = (await response.json()) as CompanyResponse;
  revalidatePath('/pc/companies');
  return { company };
}

export async function updateCompany(
  id: number,
  input: unknown,
): Promise<CompanyResult> {
  if (
    !isValidId(id) ||
    !isRecord(input) ||
    typeof input.name !== 'string' ||
    input.name.trim().length < 1 ||
    input.name.trim().length > 255 ||
    (input.note !== undefined && typeof input.note !== 'string') ||
    (input.jobApplicationHistory !== undefined &&
      typeof input.jobApplicationHistory !== 'string') ||
    typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0
  ) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch(`/companies/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: input.name.trim(),
      note: input.note ?? '',
      jobApplicationHistory: input.jobApplicationHistory ?? '',
      version: input.version,
    }),
  });
  if (!response.ok) return { error: await getApiError(response) };

  const company = (await response.json()) as CompanyResponse;
  revalidatePath('/pc/companies');
  return { company };
}

export async function deleteCompany(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: '企業IDが不正です。' };

  const response = await bffFetch(`/companies/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response) };

  revalidatePath('/pc/companies');
  return { success: true };
}
