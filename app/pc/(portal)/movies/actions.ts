'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

export interface MovieResponse {
  id: number;
  name: string;
  castId: number | null;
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

export interface CastResponse {
  id: number;
  name: string;
  link: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

type MovieResult = { movie: MovieResponse } | { error: string };
type CastResult = { cast: CastResponse } | { error: string };
type DeleteResult = { success: true } | { error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

function isValidOptionalId(value: unknown) {
  return value === undefined || (typeof value === 'number' && isValidId(value));
}

function isValidLink(value: unknown) {
  return value === undefined || (typeof value === 'string' && value.length <= 255);
}

function isValidName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length >= 1 &&
    value.trim().length <= 50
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

function isValidMovieInput(
  input: unknown,
): input is Record<string, unknown> & { name: string; genre: number } {
  return (
    isRecord(input) &&
    isValidName(input.name) &&
    typeof input.genre === 'number' &&
    Number.isSafeInteger(input.genre) &&
    input.genre > 0 &&
    isValidOptionalId(input.castId) &&
    isValidLink(input.link) &&
    (input.note === undefined || typeof input.note === 'string') &&
    (input.isAdult === undefined || typeof input.isAdult === 'boolean')
  );
}

function isValidCastInput(
  input: unknown,
): input is Record<string, unknown> & { name: string } {
  return (
    isRecord(input) &&
    isValidName(input.name) &&
    isValidLink(input.link)
  );
}

export async function getMovie(id: number): Promise<MovieResult> {
  if (!isValidId(id)) return { error: '動画IDが不正です。' };

  const response = await bffFetch(`/movies/${id}`);
  if (!response.ok) return { error: await getApiError(response, '動画') };

  return { movie: (await response.json()) as MovieResponse };
}

export async function createMovie(input: unknown): Promise<MovieResult> {
  if (!isValidMovieInput(input)) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch('/movies', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name.trim(),
      genre: input.genre,
      ...(input.castId === undefined ? {} : { castId: input.castId }),
      ...(input.link === undefined ? {} : { link: input.link }),
      ...(input.note === undefined ? {} : { note: input.note }),
      ...(input.isAdult === undefined ? {} : { isAdult: input.isAdult }),
    }),
  });
  if (!response.ok) return { error: await getApiError(response, '動画') };

  const movie = (await response.json()) as MovieResponse;
  revalidatePath('/pc/movies');
  return { movie };
}

export async function updateMovie(
  id: number,
  input: unknown,
): Promise<MovieResult> {
  if (
    !isValidId(id) ||
    !isValidMovieInput(input) ||
    typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0
  ) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch(`/movies/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: input.name.trim(),
      genre: input.genre,
      version: input.version,
      ...(input.castId === undefined ? {} : { castId: input.castId }),
      ...(input.link === undefined ? {} : { link: input.link }),
      ...(input.note === undefined ? {} : { note: input.note }),
      ...(input.isAdult === undefined ? {} : { isAdult: input.isAdult }),
    }),
  });
  if (!response.ok) return { error: await getApiError(response, '動画') };

  const movie = (await response.json()) as MovieResponse;
  revalidatePath('/pc/movies');
  return { movie };
}

export async function deleteMovie(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: '動画IDが不正です。' };

  const response = await bffFetch(`/movies/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response, '動画') };

  revalidatePath('/pc/movies');
  return { success: true };
}

export async function getCast(id: number): Promise<CastResult> {
  if (!isValidId(id)) return { error: '出演者IDが不正です。' };

  const response = await bffFetch(`/casts/${id}`);
  if (!response.ok) return { error: await getApiError(response, '出演者') };

  return { cast: (await response.json()) as CastResponse };
}

export async function createCast(input: unknown): Promise<CastResult> {
  if (!isValidCastInput(input)) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch('/casts', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name.trim(),
      ...(input.link === undefined ? {} : { link: input.link }),
    }),
  });
  if (!response.ok) return { error: await getApiError(response, '出演者') };

  const cast = (await response.json()) as CastResponse;
  revalidatePath('/pc/movies');
  return { cast };
}

export async function updateCast(
  id: number,
  input: unknown,
): Promise<CastResult> {
  if (
    !isValidId(id) ||
    !isValidCastInput(input) ||
    typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0
  ) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch(`/casts/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: input.name.trim(),
      version: input.version,
      ...(input.link === undefined ? {} : { link: input.link }),
    }),
  });
  if (!response.ok) return { error: await getApiError(response, '出演者') };

  const cast = (await response.json()) as CastResponse;
  revalidatePath('/pc/movies');
  return { cast };
}

export async function deleteCast(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: '出演者IDが不正です。' };

  const response = await bffFetch(`/casts/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await getApiError(response, '出演者') };

  revalidatePath('/pc/movies');
  return { success: true };
}
