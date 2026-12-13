'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

type UserRole = 'ADMIN' | 'GENERAL';

interface UserResponse {
  id: number;
  name: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

type ActionResult = { user: UserResponse } | { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRole(value: unknown): value is UserRole {
  return value === 'ADMIN' || value === 'GENERAL';
}

function isValidPassword(value: string) {
  return value.length >= 4 && value.length <= 20 && /^[a-zA-Z0-9]+$/.test(value);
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
  return `ユーザーの保存に失敗しました (HTTP ${response.status})`;
}

async function saveUser(
  endpoint: string,
  method: 'POST' | 'PUT',
  body: Record<string, unknown>,
): Promise<ActionResult> {
  const response = await bffFetch(endpoint, {
    method,
    body: JSON.stringify(body),
  });

  if (!response.ok) return { error: await getApiError(response) };

  const user = (await response.json()) as UserResponse;
  revalidatePath('/pc/users');
  return { user };
}

export async function getUser(id: number): Promise<ActionResult> {
  if (!Number.isSafeInteger(id) || id < 1) {
    return { error: 'ユーザーIDが不正です。' };
  }

  const response = await bffFetch(`/users/${id}`);
  if (!response.ok) return { error: await getApiError(response) };

  const user = (await response.json()) as UserResponse;
  return { user };
}

export async function createUser(input: unknown): Promise<ActionResult> {
  if (
    !isRecord(input) ||
    typeof input.name !== 'string' ||
    input.name.length < 1 ||
    input.name.length > 50 ||
    typeof input.password !== 'string' ||
    !isValidPassword(input.password) ||
    (input.role !== undefined && !isRole(input.role))
  ) {
    return { error: '入力内容を確認してください。' };
  }

  return saveUser('/users', 'POST', {
    name: input.name,
    password: input.password,
    ...(input.role ? { role: input.role } : {}),
  });
}

export async function updateUser(
  id: number,
  input: unknown,
): Promise<ActionResult> {
  if (
    !Number.isSafeInteger(id) ||
    id < 1 ||
    !isRecord(input) ||
    typeof input.name !== 'string' ||
    input.name.length < 1 ||
    input.name.length > 50 ||
    !isRole(input.role) ||
    typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0 ||
    (input.password !== undefined &&
      input.password !== '' &&
      (typeof input.password !== 'string' || !isValidPassword(input.password)))
  ) {
    return { error: '入力内容を確認してください。' };
  }

  return saveUser(`/users/${id}`, 'PUT', {
    name: input.name,
    role: input.role,
    version: input.version,
    ...(input.password ? { password: input.password } : {}),
  });
}
