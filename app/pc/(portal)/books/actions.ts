'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

export interface BookResponse {
  id: number;
  name: string;
  authorId: number | null;
  link: string | null;
  note: string | null;
  genre: number;
  isAdult: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

export interface AuthorResponse {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

type BookResult = { book: BookResponse } | { error: string };
type AuthorResult = { author: AuthorResponse } | { error: string };
type DeleteResult = { success: true } | { error: string };

type BookInput = {
  name: string;
  authorId: number;
  genre: number;
  link?: string;
  note?: string;
  isAdult?: boolean;
  version?: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

function isValidGenre(genre: number) {
  return [1, 2, 3, 4, 99].includes(genre);
}

function isValidBookInput(input: unknown): input is BookInput {
  if (
    !isRecord(input) ||
    typeof input.name !== 'string' ||
    input.name.trim().length < 1 ||
    input.name.trim().length > 50 ||
    typeof input.authorId !== 'number' ||
    !isValidId(input.authorId) ||
    typeof input.genre !== 'number' ||
    !isValidGenre(input.genre)
  ) {
    return false;
  }

  return (
    (input.link === undefined ||
      (typeof input.link === 'string' && input.link.length <= 255)) &&
    (input.note === undefined || typeof input.note === 'string') &&
    (input.isAdult === undefined || typeof input.isAdult === 'boolean')
  );
}

function isValidAuthorInput(
  input: unknown,
): input is Record<string, unknown> & { name: string } {
  return (
    isRecord(input) &&
    typeof input.name === 'string' &&
    input.name.trim().length >= 1 &&
    input.name.trim().length <= 50
  );
}

async function getApiError(response: Response, resource: string) {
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
  return `${resource}の操作に失敗しました (HTTP ${response.status})`;
}

export async function getBook(id: number): Promise<BookResult> {
  if (!isValidId(id)) return { error: '本のIDが不正です。' };

  const response = await bffFetch(`/books/${id}`);
  if (!response.ok) return { error: await getApiError(response, '本') };

  return { book: (await response.json()) as BookResponse };
}

export async function createBook(input: unknown): Promise<BookResult> {
  if (!isValidBookInput(input)) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch('/books', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name.trim(),
      authorId: input.authorId,
      genre: input.genre,
      ...(input.link === undefined ? {} : { link: input.link.trim() }),
      ...(input.note === undefined ? {} : { note: input.note }),
      ...(input.isAdult === undefined ? {} : { isAdult: input.isAdult }),
    }),
  });
  if (!response.ok) return { error: await getApiError(response, '本') };

  const book = (await response.json()) as BookResponse;
  revalidatePath('/pc/books');
  return { book };
}

export async function updateBook(
  id: number,
  input: unknown,
): Promise<BookResult> {
  if (
    !isValidId(id) ||
    !isValidBookInput(input) ||
    typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0
  ) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch(`/books/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: input.name.trim(),
      authorId: input.authorId,
      genre: input.genre,
      version: input.version,
      ...(input.link === undefined ? {} : { link: input.link.trim() }),
      ...(input.note === undefined ? {} : { note: input.note }),
      ...(input.isAdult === undefined ? {} : { isAdult: input.isAdult }),
    }),
  });
  if (!response.ok) return { error: await getApiError(response, '本') };

  const book = (await response.json()) as BookResponse;
  revalidatePath('/pc/books');
  return { book };
}

export async function deleteBook(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: '本のIDが不正です。' };

  const response = await bffFetch(`/books/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response, '本') };

  revalidatePath('/pc/books');
  return { success: true };
}

export async function getAuthor(id: number): Promise<AuthorResult> {
  if (!isValidId(id)) return { error: '著者IDが不正です。' };

  const response = await bffFetch(`/authors/${id}`);
  if (!response.ok) return { error: await getApiError(response, '著者') };

  return { author: (await response.json()) as AuthorResponse };
}

export async function createAuthor(input: unknown): Promise<AuthorResult> {
  if (!isValidAuthorInput(input)) {
    return { error: '著者名は1〜50文字で入力してください。' };
  }

  const response = await bffFetch('/authors', {
    method: 'POST',
    body: JSON.stringify({ name: input.name.trim() }),
  });
  if (!response.ok) return { error: await getApiError(response, '著者') };

  const author = (await response.json()) as AuthorResponse;
  revalidatePath('/pc/books');
  return { author };
}

export async function updateAuthor(
  id: number,
  input: unknown,
): Promise<AuthorResult> {
  if (
    !isValidId(id) ||
    !isValidAuthorInput(input) ||
    !isRecord(input) ||
    typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0
  ) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch(`/authors/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: input.name.trim(),
      version: input.version,
    }),
  });
  if (!response.ok) return { error: await getApiError(response, '著者') };

  const author = (await response.json()) as AuthorResponse;
  revalidatePath('/pc/books');
  return { author };
}

export async function deleteAuthor(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: '著者IDが不正です。' };

  const response = await bffFetch(`/authors/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response, '著者') };

  revalidatePath('/pc/books');
  return { success: true };
}
