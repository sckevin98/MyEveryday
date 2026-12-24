import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import { type DateKey, todayKey } from '../habits/lib';
import { newId } from '../fitness/lib';
import { type DiaryEntry, type Food, type FoodItem, type Goal, type Meal, scaleItems, type Slot, sortFoods, sortMeals, withGoal } from './lib';

const GOALS_KEY = 'nutrition.goals';

export async function readGoals(): Promise<Goal[]> {
  const row = await db.meta.get(GOALS_KEY);
  return row ? (JSON.parse(row.value) as Goal[]) : [];
}

export const useGoals = (): Goal[] | undefined => useLiveQuery(readGoals);

/** Counts from today on; earlier days keep the goal they had. */
export async function saveGoal(goal: Omit<Goal, 'from'>): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    const goals = withGoal(await readGoals(), { ...goal, from: todayKey() });
    await db.meta.put({ key: GOALS_KEY, value: JSON.stringify(goals) });
  });
}

// ── foods ────────────────────────────────────────────────────────────────────
export function useFoods(): Food[] | undefined {
  return useLiveQuery(async () => sortFoods(await db.foods.toArray()));
}

export const getFood = (id: string): Promise<Food | undefined> => db.foods.get(id);

export async function saveFood(food: Food): Promise<void> {
  await db.foods.put(food);
}

export async function deleteFood(id: string): Promise<void> {
  await db.foods.delete(id);
}

// ── meals ────────────────────────────────────────────────────────────────────
export function useMeals(): Meal[] | undefined {
  return useLiveQuery(async () => sortMeals(await db.meals.toArray()));
}

export async function saveMeal(meal: { id?: string; name: string; items: FoodItem[] }): Promise<void> {
  if (meal.id) await db.meals.update(meal.id, { name: meal.name, items: meal.items });
  else await db.meals.add({ id: newId('m'), name: meal.name, items: meal.items, createdAt: Date.now() });
}

export async function deleteMeal(id: string): Promise<void> {
  await db.meals.delete(id);
}

// ── diary ────────────────────────────────────────────────────────────────────
/** Entries of both days, oldest first. */
export function useDiary(from: DateKey, to: DateKey): DiaryEntry[] | undefined {
  return useLiveQuery(
    async () => (await db.diary.where('date').between(from, to, true, true).toArray()).sort((a, b) => a.createdAt - b.createdAt),
    [from, to],
  );
}

export async function logItems(date: DateKey, slot: Slot, items: FoodItem[]): Promise<void> {
  const now = Date.now();
  await db.diary.bulkAdd(
    // The offset keeps the order of a meal's items.
    items.map(({ name, grams, nutrients }, i) => ({ id: newId('d'), date, slot, createdAt: now + i, name, nutrients, ...(grams && { grams }) })),
  );
}

export async function logMeal(date: DateKey, slot: Slot, meal: Meal, factor = 1): Promise<void> {
  await db.transaction('rw', db.diary, db.meals, async () => {
    await logItems(date, slot, factor === 1 ? meal.items : scaleItems(meal.items, factor));
    await db.meals.update(meal.id, { lastUsed: Date.now(), lastSlot: slot });
  });
}

export async function updateEntry(entry: DiaryEntry): Promise<void> {
  await db.diary.put(entry);
}

export async function deleteEntry(id: string): Promise<void> {
  await db.diary.delete(id);
}
