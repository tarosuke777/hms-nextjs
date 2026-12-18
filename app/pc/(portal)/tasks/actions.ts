'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';
import type { TaskData } from './TaskManagement';

type TaskInput = {
  name: string;
  note: string;
  status: number;
  category: number;
  importance?: number;
  urgency?: number;
  version?: number;
};

type TaskResult = { task: TaskData } | { error: string };
type DeleteResult = { success: true } | { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

function isCode(value: unknown, validCodes: readonly number[]) {
  return typeof value === 'number' && validCodes.includes(value);
}

function isValidTaskInput(input: unknown): input is TaskInput {
  return (
    isRecord(input) &&
    typeof input.name === 'string' &&
    input.name.trim().length > 0 &&
    input.name.trim().length <= 50 &&
    typeof input.note === 'string' &&
    isCode(input.status, [1, 2, 3]) &&
    isCode(input.category, [1, 2]) &&
    (input.importance === undefined || isCode(input.importance, [1, 2])) &&
    (input.urgency === undefined || isCode(input.urgency, [1, 2]))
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
  return `タスクの操作に失敗しました (HTTP ${response.status})`;
}

function toApiInput(input: TaskInput) {
  return {
    name: input.name.trim(),
    note: input.note,
    status: input.status,
    category: input.category,
    ...(input.importance === undefined ? {} : { importance: input.importance }),
    ...(input.urgency === undefined ? {} : { urgency: input.urgency }),
  };
}

export async function getTask(id: number): Promise<TaskResult> {
  if (!isValidId(id)) return { error: 'タスクIDが不正です。' };

  const response = await bffFetch(`/tasks/${id}`);
  if (!response.ok) return { error: await getApiError(response) };

  return { task: (await response.json()) as TaskData };
}

export async function createTask(input: unknown): Promise<TaskResult> {
  if (!isValidTaskInput(input)) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch('/tasks', {
    method: 'POST',
    body: JSON.stringify(toApiInput(input)),
  });
  if (!response.ok) return { error: await getApiError(response) };

  const task = (await response.json()) as TaskData;
  revalidatePath('/pc/tasks');
  return { task };
}

export async function updateTask(
  id: number,
  input: unknown,
): Promise<TaskResult> {
  if (
    !isValidId(id) ||
    !isValidTaskInput(input) ||
    typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0
  ) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch(`/tasks/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ ...toApiInput(input), version: input.version }),
  });
  if (!response.ok) return { error: await getApiError(response) };

  const task = (await response.json()) as TaskData;
  revalidatePath('/pc/tasks');
  return { task };
}

export async function deleteTask(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: 'タスクIDが不正です。' };

  const response = await bffFetch(`/tasks/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response) };

  revalidatePath('/pc/tasks');
  return { success: true };
}
