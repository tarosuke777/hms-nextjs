'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';
import type { BusinessData, CanvasData } from './BusinessManagement';

type BusinessInput = { name: string; genre: string; status: string; overview: string; version?: number };
type BusinessResult = { business: BusinessData } | { error: string };
type CanvasResult = { canvas: CanvasData | null } | { error: string };
type DeleteResult = { success: true } | { error: string };
const businessGenreValues = ['SYSTEM_DEV', 'MOBILE_APP', 'TECH_MEDIA', 'DEV_TOOL', 'SAAS_SERVICE', 'IT_CONSULTING', 'OTHER'] as const;
const businessStatusValues = ['IDEA', 'VALIDATION', 'OPERATING', 'WITHDRAWN'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

function isBusinessInput(input: unknown): input is BusinessInput {
  return isRecord(input) && typeof input.name === 'string' && input.name.trim().length > 0 &&
    typeof input.genre === 'string' && businessGenreValues.some((genre) => genre === input.genre) &&
    typeof input.status === 'string' && businessStatusValues.some((status) => status === input.status) &&
    typeof input.overview === 'string';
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
  return `事業の操作に失敗しました (HTTP ${response.status})`;
}

export async function getBusiness(id: number): Promise<BusinessResult> {
  if (!isValidId(id)) return { error: '事業IDが不正です。' };
  const response = await bffFetch(`/businesses/${id}`);
  if (!response.ok) return { error: await getApiError(response) };
  return { business: (await response.json()) as BusinessData };
}

export async function createBusiness(input: unknown): Promise<BusinessResult> {
  if (!isBusinessInput(input)) return { error: '事業名・ジャンル・ステータスを入力してください。' };
  const response = await bffFetch('/businesses', {
    method: 'POST',
    body: JSON.stringify({ name: input.name.trim(), genre: input.genre.trim(), status: input.status.trim(), overview: input.overview }),
  });
  if (!response.ok) return { error: await getApiError(response) };
  const business = (await response.json()) as BusinessData;
  revalidatePath('/pc/businesses');
  return { business };
}

export async function updateBusiness(id: number, input: unknown): Promise<BusinessResult> {
  if (!isValidId(id) || !isBusinessInput(input) || typeof input.version !== 'number' || !Number.isSafeInteger(input.version) || input.version < 0) {
    return { error: '入力内容を確認してください。' };
  }
  const response = await bffFetch(`/businesses/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name: input.name.trim(), genre: input.genre.trim(), status: input.status.trim(), overview: input.overview, version: input.version }),
  });
  if (!response.ok) return { error: await getApiError(response) };
  const business = (await response.json()) as BusinessData;
  revalidatePath('/pc/businesses');
  return { business };
}

export async function deleteBusiness(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: '事業IDが不正です。' };
  const response = await bffFetch(`/businesses/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response) };
  revalidatePath('/pc/businesses');
  return { success: true };
}

export async function getBusinessCanvas(businessId: number): Promise<CanvasResult> {
  if (!isValidId(businessId)) return { error: '事業IDが不正です。' };
  const response = await bffFetch(`/businesses/${businessId}/canvas`);
  if (response.status === 404) return { canvas: null };
  if (!response.ok) return { error: await getApiError(response) };
  return { canvas: (await response.json()) as CanvasData };
}

function isCanvasInput(input: unknown): input is Omit<CanvasData, 'id' | 'businessId' | 'createdAt' | 'updatedAt' | 'createdBy' | 'updatedBy' | 'version'> & { version?: number } {
  if (!isRecord(input)) return false;
  const fields = ['customerSegments', 'valueProposition', 'channels', 'customerRelationships', 'revenueStreams', 'keyResources', 'keyActivities', 'keyPartners', 'costStructure'];
  return fields.every((field) => typeof input[field] === 'string') &&
    (input.version === undefined || (typeof input.version === 'number' && Number.isSafeInteger(input.version) && input.version >= 0));
}

export async function saveBusinessCanvas(businessId: number, input: unknown, version?: number): Promise<CanvasResult> {
  if (!isValidId(businessId) || !isCanvasInput(input)) return { error: 'キャンバスの入力内容を確認してください。' };
  const body = { ...input, ...(version === undefined ? {} : { version }) };
  const response = await bffFetch(`/businesses/${businessId}/canvas`, {
    method: version === undefined ? 'POST' : 'PUT',
    body: JSON.stringify(body),
  });
  if (!response.ok) return { error: await getApiError(response) };
  const canvas = (await response.json()) as CanvasData;
  revalidatePath('/pc/businesses');
  return { canvas };
}

export async function deleteBusinessCanvas(businessId: number): Promise<DeleteResult> {
  if (!isValidId(businessId)) return { error: '事業IDが不正です。' };
  const response = await bffFetch(`/businesses/${businessId}/canvas`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response) };
  revalidatePath('/pc/businesses');
  return { success: true };
}
