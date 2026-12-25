// Pure nutrition helpers: no React, no storage.
import type { NutritionDay } from '../game/engine.ts';
import type { DateKey } from '../habits/lib.ts';

export interface Nutrients {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface Food {
  /** `off_<barcode>` for Open Food Facts products, otherwise generated. */
  id: string;
  name: string;
  brand?: string;
  /** Per 100 g or 100 ml. */
  per100: Nutrients;
  /** One serving in g or ml. */
  portion?: number;
  isFavorite?: boolean;
  lastUsed?: number;
  lastGrams?: number;
}

/** Food in a concrete amount. Values are copied, so later edits of a food keep history intact. */
export interface FoodItem {
  name: string;
  /** Missing when only calories were entered. */
  grams?: number;
  nutrients: Nutrients;
}

export type Slot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export const SLOTS: { id: Slot; label: string }[] = [
  { id: 'breakfast', label: 'Frühstück' },
  { id: 'lunch', label: 'Mittagessen' },
  { id: 'dinner', label: 'Abendessen' },
  { id: 'snack', label: 'Snacks' },
];

/** The slot one is most likely eating at this hour. */
export const slotAt = (hour: number): Slot => (hour < 11 ? 'breakfast' : hour < 15 ? 'lunch' : hour < 17 ? 'snack' : 'dinner');

export interface DiaryEntry extends FoodItem {
  id: string;
  date: DateKey;
  slot: Slot;
  createdAt: number;
}

/** A saved meal that can be logged with one tap. */
export interface Meal {
  id: string;
  name: string;
  items: FoodItem[];
  createdAt: number;
  lastUsed?: number;
  lastSlot?: Slot;
}

/** Goals are valid from a date on, so a new goal never rewrites the XP of past days. */
export interface Goal {
  from: DateKey;
  kcal: number;
  protein: number;
}

const KEYS = ['kcal', 'protein', 'carbs', 'fat'] as const;
const mapNutrients = (f: (key: keyof Nutrients) => number) => Object.fromEntries(KEYS.map((k) => [k, f(k)])) as unknown as Nutrients;

export const sumNutrients = (items: FoodItem[]): Nutrients =>
  mapNutrients((k) => items.reduce((sum, i) => sum + i.nutrients[k], 0));

export const itemOf = (food: Food, grams: number): FoodItem => ({
  name: food.name,
  grams,
  nutrients: mapNutrients((k) => (food.per100[k] * grams) / 100),
});

const scale = (n: Nutrients, factor: number) => mapNutrients((k) => n[k] * factor);

/** Same food, other amount. Items without an amount cannot be changed this way. */
export function withGrams<T extends FoodItem>(item: T, grams: number): T {
  if (!item.grams || grams <= 0) return item;
  return { ...item, grams, nutrients: scale(item.nutrients, grams / item.grams) };
}

export const scaleItems = (items: FoodItem[], factor: number): FoodItem[] =>
  items.map((i) => ({ ...i, ...(i.grams && { grams: Math.round(i.grams * factor * 10) / 10 }), nutrients: scale(i.nutrients, factor) }));

/** Favorites first, then most recently used. */
export function sortFoods(foods: Food[]): Food[] {
  return [...foods].sort((a, b) => Number(b.isFavorite ?? false) - Number(a.isFavorite ?? false) || (b.lastUsed ?? 0) - (a.lastUsed ?? 0));
}

export const sortMeals = (meals: Meal[]) =>
  [...meals].sort((a, b) => (b.lastUsed ?? b.createdAt) - (a.lastUsed ?? a.createdAt));

/** Meals for an empty slot: the ones last eaten there, or never used yet. */
export const suggestedMeals = (meals: Meal[], slot: Slot) =>
  sortMeals(meals).filter((m) => !m.lastSlot || m.lastSlot === slot).slice(0, 3);

export function goalFor(goals: Goal[], date: DateKey): Goal | undefined {
  return goals.filter((g) => g.from <= date).sort((a, b) => b.from.localeCompare(a.from))[0];
}

export const withGoal = (goals: Goal[], goal: Goal) => [...goals.filter((g) => g.from !== goal.from), goal];

/** Rows for the leveling engine. Eating little is deliberately not rewarded. */
export function nutritionDays(entries: DiaryEntry[], goals: Goal[]): NutritionDay[] {
  const days = new Map<DateKey, DiaryEntry[]>();
  for (const e of entries) days.set(e.date, [...(days.get(e.date) ?? []), e]);
  return [...days].map(([date, list]) => {
    const goal = goalFor(goals, date);
    return {
      date,
      isLogged: new Set(list.map((e) => e.slot)).size >= 2,
      isProteinMet: !!goal && goal.protein > 0 && sumNutrients(list).protein >= goal.protein,
    };
  });
}

// ── goal estimate ────────────────────────────────────────────────────────────
export const ACTIVITIES = [
  { value: '1.2', label: 'Kaum Bewegung, viel Sitzen' },
  { value: '1.375', label: '1 bis 3 Mal Sport pro Woche' },
  { value: '1.55', label: '3 bis 5 Mal Sport pro Woche' },
  { value: '1.725', label: 'Fast täglich Sport' },
];

export const AIMS = [
  { value: '-300', label: 'Leicht abnehmen' },
  { value: '0', label: 'Gewicht halten' },
  { value: '250', label: 'Muskeln aufbauen' },
];

export const MIN_KCAL = 1200;

/** Mifflin-St Jeor for adults, rounded to 50 kcal; protein at 1.6 g per kg. */
export function estimateGoal(p: { isMale: boolean; kg: number; cm: number; age: number; activity: number; aim: number }): Omit<Goal, 'from'> {
  const base = 10 * p.kg + 6.25 * p.cm - 5 * p.age + (p.isMale ? 5 : -161);
  return {
    kcal: Math.max(MIN_KCAL, Math.round((base * p.activity + p.aim) / 50) * 50),
    protein: Math.round((p.kg * 1.6) / 5) * 5,
  };
}

// ── formatting ───────────────────────────────────────────────────────────────
export const formatInt = (n: number) => Math.round(n).toLocaleString('de-DE');
export const formatKcal = (n: number) => `${formatInt(n)} kcal`;
export const formatGrams = (n: number) => `${n.toLocaleString('de-DE', { maximumFractionDigits: 1 })} g`;
export const formatMacros = (n: Nutrients) => `E ${formatInt(n.protein)} · KH ${formatInt(n.carbs)} · F ${formatInt(n.fat)} g`;

export const mealDetail = (m: Meal) => `${formatKcal(sumNutrients(m.items).kcal)} · ${m.items.map((i) => i.name).join(', ')}`;
