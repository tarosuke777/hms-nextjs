'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

export type MemoryNoteKind = 'RECALL' | 'IMAGINE';

export interface MemoryNoteData {
  id: number;
  kind: MemoryNoteKind;
  title: string;
  cue: string | null;
  body: string;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

type MemoryNoteInput = {
  kind: MemoryNoteKind;
  title: string;
  cue?: string;
  body: string;
  version?: number;
};

type MemoryNoteResult = { memoryNote: MemoryNoteData } | { error: string };
type DeleteResult = { success: true } | { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

function isMemoryNoteKind(value: unknown): value is MemoryNoteKind {
  return value === 'RECALL' || value === 'IMAGINE';
}

function isValidInput(input: unknown): input is MemoryNoteInput {
  return (
    isRecord(input) &&
    isMemoryNoteKind(input.kind) &&
    typeof input.title === 'string' &&
    input.title.trim().length > 0 &&
    typeof input.body === 'string' &&
    input.body.trim().length > 0 &&
    (input.cue === undefined || typeof input.cue === 'string')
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
  return `メモリノートの操作に失敗しました (HTTP ${response.status})`;
}

export async function getMemoryNote(id: number): Promise<MemoryNoteResult> {
  if (!isValidId(id)) return { error: 'メモリノートIDが不正です。' };
  const response = await bffFetch(`/memory-notes/${id}`);
  if (!response.ok) return { error: await getApiError(response) };
  return { memoryNote: (await response.json()) as MemoryNoteData };
}

export async function createMemoryNote(input: unknown): Promise<MemoryNoteResult> {
  if (!isValidInput(input)) return { error: '入力内容を確認してください。' };
  const payload = {
    kind: input.kind,
    title: input.title,
    body: input.body,
    ...(input.cue === undefined ? {} : { cue: input.cue }),
  };
  const response = await bffFetch('/memory-notes', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!response.ok) return { error: await getApiError(response) };
  const memoryNote = (await response.json()) as MemoryNoteData;
  revalidatePath('/pc/memory-notes');
  return { memoryNote };
}

export async function updateMemoryNote(
  id: number,
  input: unknown,
): Promise<MemoryNoteResult> {
  if (
    !isValidId(id) ||
    !isValidInput(input) ||
    typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0
  ) {
    return { error: '入力内容を確認してください。' };
  }
  const payload = {
    kind: input.kind,
    title: input.title,
    body: input.body,
    version: input.version,
    ...(input.cue === undefined ? {} : { cue: input.cue }),
  };
  const response = await bffFetch(`/memory-notes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  if (!response.ok) return { error: await getApiError(response) };
  const memoryNote = (await response.json()) as MemoryNoteData;
  revalidatePath('/pc/memory-notes');
  return { memoryNote };
}

export async function deleteMemoryNote(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: 'メモリノートIDが不正です。' };
  const response = await bffFetch(`/memory-notes/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response) };
  revalidatePath('/pc/memory-notes');
  return { success: true };
}
