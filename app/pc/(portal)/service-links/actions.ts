'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

export interface ServiceLinkData {
  id: number;
  title: string;
  description: string | null;
  url: string;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

type ServiceLinkResult = { serviceLink: ServiceLinkData } | { error: string };
type DeleteResult = { success: true } | { error: string };
type ServiceLinkInput = {
  title: string;
  url: string;
  description?: string;
  version?: number;
};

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
  return `サービスリンクの操作に失敗しました (HTTP ${response.status})`;
}

function isValidInput(input: unknown, requireVersion: boolean): input is ServiceLinkInput {
  return (
    isRecord(input) &&
    typeof input.title === 'string' &&
    input.title.trim().length >= 1 &&
    input.title.trim().length <= 100 &&
    typeof input.url === 'string' &&
    input.url.trim().length >= 1 &&
    input.url.trim().length <= 512 &&
    (input.description === undefined || typeof input.description === 'string') &&
    (!requireVersion ||
      (typeof input.version === 'number' &&
        Number.isSafeInteger(input.version) &&
        input.version >= 0))
  );
}

export async function getServiceLink(id: number): Promise<ServiceLinkResult> {
  if (!isValidId(id)) return { error: 'サービスリンクIDが不正です。' };

  const response = await bffFetch(`/service-links/${id}`);
  if (!response.ok) return { error: await getApiError(response) };
  return { serviceLink: (await response.json()) as ServiceLinkData };
}

export async function createServiceLink(input: unknown): Promise<ServiceLinkResult> {
  if (!isValidInput(input, false)) return { error: '入力内容を確認してください。' };

  const response = await bffFetch('/service-links', {
    method: 'POST',
    body: JSON.stringify({
      title: input.title.trim(),
      url: input.url.trim(),
      ...(input.description === undefined ? {} : { description: input.description }),
    }),
  });
  if (!response.ok) return { error: await getApiError(response) };

  const serviceLink = (await response.json()) as ServiceLinkData;
  revalidatePath('/pc/service-links');
  return { serviceLink };
}

export async function updateServiceLink(
  id: number,
  input: unknown,
): Promise<ServiceLinkResult> {
  if (!isValidId(id) || !isValidInput(input, true)) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch(`/service-links/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      title: input.title.trim(),
      url: input.url.trim(),
      description: input.description ?? '',
      version: input.version,
    }),
  });
  if (!response.ok) return { error: await getApiError(response) };

  const serviceLink = (await response.json()) as ServiceLinkData;
  revalidatePath('/pc/service-links');
  return { serviceLink };
}

export async function deleteServiceLink(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: 'サービスリンクIDが不正です。' };

  const response = await bffFetch(`/service-links/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response) };

  revalidatePath('/pc/service-links');
  return { success: true };
}
