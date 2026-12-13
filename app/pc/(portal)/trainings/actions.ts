'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

export interface TrainingMenuResponse {
  id: number;
  name: string;
  targetAreaId: number | null;
  link: string | null;
  maxWeight: number | null;
  maxReps: number | null;
  maxSets: number | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

export interface TrainingResponse {
  trainingId: number;
  trainingDate: string;
  trainingMenuId: number | null;
  trainingAreaId: number | null;
  weight: number | null;
  reps: number | null;
  sets: number | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

type TrainingMenuResult =
  | { trainingMenu: TrainingMenuResponse }
  | { error: string };
type TrainingResult = { training: TrainingResponse } | { error: string };
type DeleteResult = { success: true } | { error: string };

type TrainingMenuInput = {
  name: string;
  targetAreaId?: number;
  link?: string;
  maxWeight?: number;
  maxReps?: number;
  maxSets?: number;
  version?: number;
};

type TrainingInput = {
  trainingDate: string;
  trainingMenuId?: number;
  weight?: number;
  reps?: number;
  sets?: number;
  version?: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

function isOptionalInteger(value: unknown): value is number | undefined {
  return value === undefined || (typeof value === 'number' && Number.isSafeInteger(value));
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function isValidTrainingMenuInput(
  input: unknown,
): input is TrainingMenuInput {
  if (
    !isRecord(input) ||
    typeof input.name !== 'string' ||
    input.name.trim().length < 1 ||
    input.name.trim().length > 50 ||
    !isOptionalInteger(input.targetAreaId) ||
    (input.targetAreaId !== undefined && !isValidId(input.targetAreaId)) ||
    (input.link !== undefined &&
      (typeof input.link !== 'string' || input.link.length > 255)) ||
    !isOptionalInteger(input.maxWeight) ||
    !isOptionalInteger(input.maxReps) ||
    !isOptionalInteger(input.maxSets)
  ) {
    return false;
  }
  return true;
}

function isValidTrainingInput(input: unknown): input is TrainingInput {
  return (
    isRecord(input) &&
    typeof input.trainingDate === 'string' &&
    isValidDate(input.trainingDate) &&
    isOptionalInteger(input.trainingMenuId) &&
    (input.trainingMenuId === undefined || isValidId(input.trainingMenuId)) &&
    isOptionalInteger(input.weight) &&
    isOptionalInteger(input.reps) &&
    isOptionalInteger(input.sets)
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

export async function getTrainingMenu(
  id: number,
): Promise<TrainingMenuResult> {
  if (!isValidId(id)) return { error: 'トレーニングメニューIDが不正です。' };

  const response = await bffFetch(`/training-menus/${id}`);
  if (!response.ok) {
    return { error: await getApiError(response, 'トレーニングメニュー') };
  }

  return { trainingMenu: (await response.json()) as TrainingMenuResponse };
}

export async function createTrainingMenu(
  input: unknown,
): Promise<TrainingMenuResult> {
  if (!isValidTrainingMenuInput(input)) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch('/training-menus', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name.trim(),
      ...(input.targetAreaId === undefined
        ? {}
        : { targetAreaId: input.targetAreaId }),
      ...(input.link === undefined ? {} : { link: input.link.trim() }),
      ...(input.maxWeight === undefined ? {} : { maxWeight: input.maxWeight }),
      ...(input.maxReps === undefined ? {} : { maxReps: input.maxReps }),
      ...(input.maxSets === undefined ? {} : { maxSets: input.maxSets }),
    }),
  });
  if (!response.ok) {
    return { error: await getApiError(response, 'トレーニングメニュー') };
  }

  const trainingMenu = (await response.json()) as TrainingMenuResponse;
  revalidatePath('/pc/trainings');
  return { trainingMenu };
}

export async function updateTrainingMenu(
  id: number,
  input: unknown,
): Promise<TrainingMenuResult> {
  if (
    !isValidId(id) ||
    !isValidTrainingMenuInput(input) ||
    typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0
  ) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch(`/training-menus/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: input.name.trim(),
      version: input.version,
      ...(input.targetAreaId === undefined
        ? {}
        : { targetAreaId: input.targetAreaId }),
      ...(input.link === undefined ? {} : { link: input.link.trim() }),
      ...(input.maxWeight === undefined ? {} : { maxWeight: input.maxWeight }),
      ...(input.maxReps === undefined ? {} : { maxReps: input.maxReps }),
      ...(input.maxSets === undefined ? {} : { maxSets: input.maxSets }),
    }),
  });
  if (!response.ok) {
    return { error: await getApiError(response, 'トレーニングメニュー') };
  }

  const trainingMenu = (await response.json()) as TrainingMenuResponse;
  revalidatePath('/pc/trainings');
  return { trainingMenu };
}

export async function deleteTrainingMenu(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: 'トレーニングメニューIDが不正です。' };

  const response = await bffFetch(`/training-menus/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    return { error: await getApiError(response, 'トレーニングメニュー') };
  }

  revalidatePath('/pc/trainings');
  return { success: true };
}

export async function getTraining(id: number): Promise<TrainingResult> {
  if (!isValidId(id)) return { error: 'トレーニングIDが不正です。' };

  const response = await bffFetch(`/trainings/${id}`);
  if (!response.ok) {
    return { error: await getApiError(response, 'トレーニング') };
  }

  return { training: (await response.json()) as TrainingResponse };
}

export async function createTraining(
  input: unknown,
): Promise<TrainingResult> {
  if (!isValidTrainingInput(input)) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch('/trainings', {
    method: 'POST',
    body: JSON.stringify({
      trainingDate: input.trainingDate,
      ...(input.trainingMenuId === undefined
        ? {}
        : { trainingMenuId: input.trainingMenuId }),
      ...(input.weight === undefined ? {} : { weight: input.weight }),
      ...(input.reps === undefined ? {} : { reps: input.reps }),
      ...(input.sets === undefined ? {} : { sets: input.sets }),
    }),
  });
  if (!response.ok) {
    return { error: await getApiError(response, 'トレーニング') };
  }

  const training = (await response.json()) as TrainingResponse;
  revalidatePath('/pc/trainings');
  return { training };
}

export async function updateTraining(
  id: number,
  input: unknown,
): Promise<TrainingResult> {
  if (
    !isValidId(id) ||
    !isValidTrainingInput(input) ||
    typeof input.version !== 'number' ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0
  ) {
    return { error: '入力内容を確認してください。' };
  }

  const response = await bffFetch(`/trainings/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      trainingDate: input.trainingDate,
      version: input.version,
      ...(input.trainingMenuId === undefined
        ? {}
        : { trainingMenuId: input.trainingMenuId }),
      ...(input.weight === undefined ? {} : { weight: input.weight }),
      ...(input.reps === undefined ? {} : { reps: input.reps }),
      ...(input.sets === undefined ? {} : { sets: input.sets }),
    }),
  });
  if (!response.ok) {
    return { error: await getApiError(response, 'トレーニング') };
  }

  const training = (await response.json()) as TrainingResponse;
  revalidatePath('/pc/trainings');
  return { training };
}

export async function deleteTraining(id: number): Promise<DeleteResult> {
  if (!isValidId(id)) return { error: 'トレーニングIDが不正です。' };

  const response = await bffFetch(`/trainings/${id}`, { method: 'DELETE' });
  if (!response.ok) {
    return { error: await getApiError(response, 'トレーニング') };
  }

  revalidatePath('/pc/trainings');
  return { success: true };
}
