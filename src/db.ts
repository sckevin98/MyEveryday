import Dexie, { type EntityTable, type Table } from 'dexie';
import type { Exercise, Plan, Workout } from './features/fitness/lib';
import type { DateKey, Habit } from './features/habits/lib';
import type { SolvedPuzzle } from './features/chess/lib';
import type { SolvedGame } from './features/games/lib';
import type { DiaryEntry, Food, Meal } from './features/nutrition/lib';
import type { PlanEntry, Review } from './features/planner/lib';
import type { WeightEntry } from './features/weight/lib';

export interface MetaRow {
  key: string;
  value: string;
}

export interface BonusDone {
  date: DateKey;
  questId: string;
}

// One IndexedDB for all modules. Each new module adds its tables in a new
// `db.version(n)` block; never edit an already shipped version.
export const db = new Dexie('myeveryday') as Dexie & {
  habits: EntityTable<Habit, 'id'>;
  meta: EntityTable<MetaRow, 'key'>;
  bonusDone: Table<BonusDone, [DateKey, string]>;
  /** Custom exercises only; the built-in ones live in features/fitness/exercises.ts. */
  exercises: EntityTable<Exercise, 'id'>;
  plans: EntityTable<Plan, 'id'>;
  workouts: EntityTable<Workout, 'id'>;
  planEntries: EntityTable<PlanEntry, 'id'>;
  reviews: EntityTable<Review, 'date'>;
  /** Used or own foods, also the offline copy of scanned products. */
  foods: EntityTable<Food, 'id'>;
  meals: EntityTable<Meal, 'id'>;
  diary: EntityTable<DiaryEntry, 'id'>;
  weights: EntityTable<WeightEntry, 'date'>;
  solvedPuzzles: EntityTable<SolvedPuzzle, 'id'>;
  solvedGames: EntityTable<SolvedGame, 'id'>;
};

db.version(1).stores({
  habits: 'id, order, category',
});

db.version(2).stores({
  meta: 'key',
  bonusDone: '[date+questId], date',
});

db.version(3).stores({
  exercises: 'id',
  plans: 'id, createdAt',
  workouts: 'id, startedAt',
});

db.version(4).stores({
  planEntries: 'id, date',
  reviews: 'date',
});

db.version(5).stores({
  foods: 'id',
  meals: 'id',
  diary: 'id, date',
});

db.version(6).stores({
  weights: 'date',
});

db.version(7).stores({
  solvedPuzzles: 'id, date',
});

db.version(8).stores({
  solvedGames: 'id, date',
});

export interface Backup {
  app: 'myeveryday';
  version: 8;
  exportedAt: string;
  habits: Habit[];
  meta?: MetaRow[];
  bonusDone?: BonusDone[];
  exercises?: Exercise[];
  plans?: Plan[];
  workouts?: Workout[];
  planEntries?: PlanEntry[];
  reviews?: Review[];
  foods?: Food[];
  meals?: Meal[];
  diary?: DiaryEntry[];
  weights?: WeightEntry[];
  solvedPuzzles?: SolvedPuzzle[];
  solvedGames?: SolvedGame[];
}

const ALL_TABLES = () => [
  db.habits, db.meta, db.bonusDone, db.exercises, db.plans, db.workouts, db.planEntries, db.reviews,
  db.foods, db.meals, db.diary, db.weights,
  db.solvedPuzzles, db.solvedGames,
];

export async function exportBackup(): Promise<Backup> {
  return {
    app: 'myeveryday',
    version: 8,
    exportedAt: new Date().toISOString(),
    habits: await db.habits.toArray(),
    meta: await db.meta.toArray(),
    bonusDone: await db.bonusDone.toArray(),
    exercises: await db.exercises.toArray(),
    plans: await db.plans.toArray(),
    workouts: await db.workouts.toArray(),
    planEntries: await db.planEntries.toArray(),
    reviews: await db.reviews.toArray(),
    foods: await db.foods.toArray(),
    meals: await db.meals.toArray(),
    diary: await db.diary.toArray(),
    weights: await db.weights.toArray(),
    solvedPuzzles: await db.solvedPuzzles.toArray(),
    solvedGames: await db.solvedGames.toArray(),
  };
}

/** Replaces everything with the backup. Old MyHabits backups only carry habits. */
export async function restoreBackup(b: Omit<Backup, 'app' | 'version' | 'exportedAt'>): Promise<void> {
  await db.transaction('rw', ALL_TABLES(), async () => {
    await Promise.all(ALL_TABLES().map((t) => t.clear()));
    await db.habits.bulkPut(b.habits.map((h, i) => ({ ...h, order: h.order ?? i })));
    if (b.meta) await db.meta.bulkPut(b.meta);
    if (b.bonusDone) await db.bonusDone.bulkPut(b.bonusDone);
    if (b.exercises) await db.exercises.bulkPut(b.exercises);
    if (b.plans) await db.plans.bulkPut(b.plans);
    if (b.workouts) await db.workouts.bulkPut(b.workouts);
    if (b.planEntries) await db.planEntries.bulkPut(b.planEntries);
    if (b.reviews) await db.reviews.bulkPut(b.reviews);
    if (b.foods) await db.foods.bulkPut(b.foods);
    if (b.meals) await db.meals.bulkPut(b.meals);
    if (b.diary) await db.diary.bulkPut(b.diary);
    if (b.weights) await db.weights.bulkPut(b.weights);
    if (b.solvedPuzzles) await db.solvedPuzzles.bulkPut(b.solvedPuzzles);
    if (b.solvedGames) await db.solvedGames.bulkPut(b.solvedGames);
  });
}

export async function wipeAll(): Promise<void> {
  await db.transaction('rw', ALL_TABLES(), async () => {
    await Promise.all(ALL_TABLES().map((t) => t.clear()));
  });
}
