'use server';

import { revalidatePath } from 'next/cache';
import { bffFetch } from '@/lib/bff-client';

export interface FoodData {
  id: number;
  name: string;
  caloriesKcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

export interface MealLogData {
  id: number;
  eatenDate: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' | null;
  foodId: number;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  updatedBy: number;
  version: number;
}

export interface DailyNutritionSummaryData {
  eatenDate: string;
  caloriesKcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
}

type Result<T> = { value: T } | { error: string };
type DeleteResult = { success: true } | { error: string };
type FoodInput = Pick<FoodData, 'name' | 'caloriesKcal' | 'proteinG' | 'fatG' | 'carbsG'> & { version?: number };
type MealInput = Pick<MealLogData, 'eatenDate' | 'foodId'> & {
  mealType?: string;
  note?: string;
  version?: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function validId(id: number) {
  return Number.isSafeInteger(id) && id > 0;
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function validFood(input: unknown): input is FoodInput {
  return isRecord(input) && typeof input.name === 'string' && input.name.trim().length > 0 &&
    ['caloriesKcal', 'proteinG', 'fatG', 'carbsG'].every((key) =>
      typeof input[key] === 'number' && Number.isFinite(input[key]) && input[key] >= 0,
    );
}

function validMeal(input: unknown): input is MealInput {
  return isRecord(input) && typeof input.eatenDate === 'string' && validDate(input.eatenDate) &&
    typeof input.foodId === 'number' && validId(input.foodId) &&
    (input.mealType === undefined || typeof input.mealType === 'string') &&
    (input.note === undefined || typeof input.note === 'string');
}

async function apiError(response: Response, resource: string) {
  const body = await response.text();
  if (body) {
    try {
      const parsed: unknown = JSON.parse(body);
      if (isRecord(parsed)) {
        for (const key of ['detail', 'title', 'message']) if (typeof parsed[key] === 'string') return parsed[key];
      }
    } catch { return body; }
  }
  return `${resource}の操作に失敗しました (HTTP ${response.status})`;
}

export async function getFood(id: number): Promise<Result<FoodData>> {
  if (!validId(id)) return { error: '食品IDが不正です。' };
  const response = await bffFetch(`/foods/${id}`);
  return response.ok ? { value: await response.json() as FoodData } : { error: await apiError(response, '食品') };
}

export async function createFood(input: unknown): Promise<Result<FoodData>> {
  if (!validFood(input)) return { error: '食品名と栄養値を確認してください。' };
  const response = await bffFetch('/foods', { method: 'POST', body: JSON.stringify({ name: input.name.trim(), caloriesKcal: input.caloriesKcal, proteinG: input.proteinG, fatG: input.fatG, carbsG: input.carbsG }) });
  if (!response.ok) return { error: await apiError(response, '食品') };
  const value = await response.json() as FoodData;
  revalidatePath('/pc/meals');
  return { value };
}

export async function updateFood(id: number, input: unknown): Promise<Result<FoodData>> {
  if (!validId(id) || !validFood(input) || !isRecord(input) || typeof input.version !== 'number' || !Number.isSafeInteger(input.version) || input.version < 0) return { error: '入力内容を確認してください。' };
  const response = await bffFetch(`/foods/${id}`, { method: 'PUT', body: JSON.stringify({ name: input.name.trim(), caloriesKcal: input.caloriesKcal, proteinG: input.proteinG, fatG: input.fatG, carbsG: input.carbsG, version: input.version }) });
  if (!response.ok) return { error: await apiError(response, '食品') };
  const value = await response.json() as FoodData;
  revalidatePath('/pc/meals');
  return { value };
}

export async function deleteFood(id: number): Promise<DeleteResult> {
  if (!validId(id)) return { error: '食品IDが不正です。' };
  const response = await bffFetch(`/foods/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await apiError(response, '食品') };
  revalidatePath('/pc/meals');
  return { success: true };
}

export async function getMealLog(id: number): Promise<Result<MealLogData>> {
  if (!validId(id)) return { error: '食事履歴IDが不正です。' };
  const response = await bffFetch(`/meal-logs/${id}`);
  return response.ok ? { value: await response.json() as MealLogData } : { error: await apiError(response, '食事履歴') };
}

export async function createMealLog(input: unknown): Promise<Result<MealLogData>> {
  if (!validMeal(input)) return { error: '入力内容を確認してください。' };
  const response = await bffFetch('/meal-logs', { method: 'POST', body: JSON.stringify({ eatenDate: input.eatenDate, foodId: input.foodId, ...(input.mealType?.trim() ? { mealType: input.mealType.trim() } : {}), ...(input.note?.trim() ? { note: input.note.trim() } : {}) }) });
  if (!response.ok) return { error: await apiError(response, '食事履歴') };
  const value = await response.json() as MealLogData;
  revalidatePath('/pc/meals');
  return { value };
}

export async function updateMealLog(id: number, input: unknown): Promise<Result<MealLogData>> {
  if (!validId(id) || !validMeal(input) || !isRecord(input) || typeof input.version !== 'number' || !Number.isSafeInteger(input.version) || input.version < 0) return { error: '入力内容を確認してください。' };
  const response = await bffFetch(`/meal-logs/${id}`, { method: 'PUT', body: JSON.stringify({ eatenDate: input.eatenDate, foodId: input.foodId, version: input.version, ...(input.mealType?.trim() ? { mealType: input.mealType.trim() } : {}), ...(input.note?.trim() ? { note: input.note.trim() } : {}) }) });
  if (!response.ok) return { error: await apiError(response, '食事履歴') };
  const value = await response.json() as MealLogData;
  revalidatePath('/pc/meals');
  return { value };
}

export async function deleteMealLog(id: number): Promise<DeleteResult> {
  if (!validId(id)) return { error: '食事履歴IDが不正です。' };
  const response = await bffFetch(`/meal-logs/${id}`, { method: 'DELETE' });
  if (!response.ok) return { error: await apiError(response, '食事履歴') };
  revalidatePath('/pc/meals');
  return { success: true };
}

export async function getMealLogDailySummary(input?: unknown): Promise<Result<DailyNutritionSummaryData[]>> {
  const params = new URLSearchParams();
  if (input !== undefined) {
    if (!isRecord(input)) return { error: '期間指定を確認してください。' };
    const startDate = typeof input.startDate === 'string' ? input.startDate.trim() : '';
    const endDate = typeof input.endDate === 'string' ? input.endDate.trim() : '';
    if (startDate && !validDate(startDate)) return { error: '開始日の形式が不正です。' };
    if (endDate && !validDate(endDate)) return { error: '終了日の形式が不正です。' };
    if (startDate && endDate && startDate > endDate) return { error: '開始日は終了日以前の日付を指定してください。' };
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
  }
  const query = params.toString();
  const response = await bffFetch(`/meal-logs/daily-summary${query ? `?${query}` : ''}`);
  if (!response.ok) return { error: await apiError(response, '日別集計') };
  const value = (await response.json() as DailyNutritionSummaryData[] | null) ?? [];
  return { value };
}
