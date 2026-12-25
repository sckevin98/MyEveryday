import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import { deleteRow, type Undo } from '../../shared/undoable';
import { type DateKey, todayKey } from '../habits/lib';
import { setEntry } from '../habits/store';
import { overdueTasks, type PlanEntry, type Review, shiftDay, sortEntries } from './lib';

const HOURS_KEY = 'planner.hours';
const DEFAULT_HOURS = { from: 6, to: 23 };

/** A planner entry with the live title and state of its habit or training plan. */
export interface ResolvedEntry extends PlanEntry {
  icon?: string;
}

/** Sorted entries from `from` to `to`, both included; undefined while loading. */
export function useEntries(from: DateKey, to: DateKey): ResolvedEntry[] | undefined {
  return useLiveQuery(async () => {
    const entries = await db.planEntries.where('date').between(from, to, true, true).toArray();
    const habits = new Map((await db.habits.toArray()).map((h) => [h.id, h]));
    const plans = new Map((await db.plans.toArray()).map((p) => [p.id, p]));
    const trained = new Set((await db.workouts.toArray()).filter((w) => w.finishedAt).map((w) => `${w.date}:${w.planId}`));
    return sortEntries(entries).map((e): ResolvedEntry => {
      if (e.ref?.kind === 'habit') {
        const h = habits.get(e.ref.id);
        return h ? { ...e, title: h.name, icon: h.icon, done: (h.entries[e.date] || 0) >= h.target } : e;
      }
      if (e.ref?.kind === 'plan') {
        return { ...e, title: plans.get(e.ref.id)?.name ?? e.title, done: trained.has(`${e.date}:${e.ref.id}`) };
      }
      return e;
    });
  }, [from, to]);
}

export async function saveEntry(entry: PlanEntry): Promise<void> {
  await db.planEntries.put(entry);
}

export const deleteEntry = (id: string): Promise<Undo> => deleteRow(db.planEntries, id);

/** Tasks toggle themselves, habit entries toggle the habit. Trainings are done by training. */
export async function toggleEntry(e: ResolvedEntry): Promise<void> {
  if (e.ref?.kind === 'plan') return;
  if (e.ref?.kind === 'habit') {
    const habit = await db.habits.get(e.ref.id);
    if (habit) await setEntry(habit.id, e.date, e.done ? 0 : habit.target);
    return;
  }
  await db.planEntries.update(e.id, { done: !e.done });
}

export function useOverdue(): PlanEntry[] | undefined {
  const today = todayKey();
  return useLiveQuery(async () => overdueTasks(await db.planEntries.where('date').below(today).toArray(), today), [today]);
}

/** Moves tasks to today without a time: their old slot says nothing about today. */
export async function moveToToday(entries: PlanEntry[]): Promise<void> {
  const date = todayKey();
  await db.planEntries.bulkPut(entries.map(({ time: _time, ...e }) => ({ ...e, date })));
}

export function useYesterdaysReview(): Review | null | undefined {
  const yesterday = shiftDay(todayKey(), -1);
  return useLiveQuery(async () => (await db.reviews.get(yesterday)) ?? null, [yesterday]);
}

export async function saveReview(answers: Review['answers'], gratitude: string): Promise<void> {
  const today = todayKey();
  await db.reviews.put({ date: shiftDay(today, -1), filledOn: today, answers, gratitude });
}

export function usePlannerHours(): { from: number; to: number } | undefined {
  return useLiveQuery(async () => {
    const [from, to] = ((await db.meta.get(HOURS_KEY))?.value ?? '').split('-').map(Number);
    return from >= 0 && to > from ? { from, to } : DEFAULT_HOURS;
  });
}

export async function setPlannerHours(from: number, to: number): Promise<void> {
  await db.meta.put({ key: HOURS_KEY, value: `${from}-${to}` });
}
