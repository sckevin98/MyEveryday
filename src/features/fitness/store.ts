import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import { deleteRow, type Undo } from '../../shared/undoable';
import { todayKey } from '../habits/lib';
import { setEntry } from '../habits/store';
import { EXERCISES } from './exercises';
import { type Exercise, finishWorkout, lastSets, newId, type Plan, prefillSets, type Workout, type WorkoutSet } from './lib';

export const LINKED_HABIT_KEY = 'fitness.habitId';
const REST_KEY = 'fitness.restSeconds';
const DEFAULT_REST = 90;
const DEFAULT_SETS = 3;

// ── reads (undefined while loading) ──────────────────────────────────────────
export function useExercises(): Exercise[] | undefined {
  return useLiveQuery(async () => [...(await db.exercises.toArray()), ...EXERCISES]);
}

export function usePlans(): Plan[] | undefined {
  return useLiveQuery(() => db.plans.orderBy('createdAt').toArray());
}

/** Newest first, including a running one. */
export function useWorkouts(): Workout[] | undefined {
  return useLiveQuery(() => db.workouts.orderBy('startedAt').reverse().toArray());
}

export interface FitnessSettings {
  restSeconds: number;
  habitId: string;
}

export function useFitnessSettings(): FitnessSettings | undefined {
  return useLiveQuery(async () => ({
    restSeconds: Number((await db.meta.get(REST_KEY))?.value ?? DEFAULT_REST),
    habitId: (await db.meta.get(LINKED_HABIT_KEY))?.value ?? '',
  }));
}

export async function setRestSeconds(seconds: number): Promise<void> {
  await db.meta.put({ key: REST_KEY, value: String(seconds) });
}

/** An empty id removes the link. */
export async function setLinkedHabit(id: string): Promise<void> {
  if (id) await db.meta.put({ key: LINKED_HABIT_KEY, value: id });
  else await db.meta.delete(LINKED_HABIT_KEY);
}

// ── exercises and plans ──────────────────────────────────────────────────────
export async function addExercise(draft: Pick<Exercise, 'name' | 'muscle'>): Promise<Exercise> {
  const exercise: Exercise = { ...draft, id: newId('x'), movement: 'custom' };
  await db.exercises.add(exercise);
  return exercise;
}

/** Also removes it from all plans; logged workouts keep their own copy. */
export async function deleteExercise(id: string): Promise<void> {
  await db.transaction('rw', db.exercises, db.plans, async () => {
    await db.exercises.delete(id);
    await db.plans.toCollection().modify((p) => {
      p.items = p.items.filter((i) => i.exerciseId !== id);
    });
  });
}

export async function savePlan(plan: Pick<Plan, 'name' | 'items'> & { id?: string }): Promise<void> {
  if (plan.id) await db.plans.update(plan.id, { name: plan.name, items: plan.items });
  else await db.plans.add({ id: newId('p'), name: plan.name, items: plan.items, createdAt: Date.now() });
}

export const deletePlan = (id: string): Promise<Undo> => deleteRow(db.plans, id);

// ── workouts ─────────────────────────────────────────────────────────────────
/** Starts a plan, or an empty workout. Does nothing while another one is running. */
export async function startWorkout(plan?: Plan): Promise<void> {
  await db.transaction('rw', db.workouts, db.exercises, async () => {
    const past = await db.workouts.toArray();
    if (past.some((w) => !w.finishedAt)) return;
    const known = new Map([...EXERCISES, ...(await db.exercises.toArray())].map((e) => [e.id, e]));
    await db.workouts.add({
      id: newId('w'),
      ...(plan && { planId: plan.id }),
      name: plan?.name ?? 'Freies Training',
      date: todayKey(),
      startedAt: Date.now(),
      exercises: (plan?.items ?? []).flatMap(({ exerciseId, sets }) => {
        const exercise = known.get(exerciseId);
        return exercise ? [{ exercise, sets: prefillSets(sets, lastSets(past, exerciseId), exercise.isTimed) }] : [];
      }),
    });
  });
}

/** Read-modify-write in one transaction, so quick taps never overwrite each other. */
async function editWorkout(id: string, edit: (w: Workout) => void): Promise<void> {
  await db.workouts.where('id').equals(id).modify((w) => edit(w));
}

export async function addToWorkout(id: string, exercise: Exercise): Promise<void> {
  const last = lastSets(await db.workouts.toArray(), exercise.id);
  await editWorkout(id, (w) => {
    w.exercises.push({ exercise, sets: prefillSets(last.length || DEFAULT_SETS, last, exercise.isTimed) });
  });
}

export async function removeFromWorkout(id: string, index: number): Promise<void> {
  await editWorkout(id, (w) => {
    w.exercises.splice(index, 1);
  });
}

export async function patchSet(id: string, exercise: number, set: number, patch: Partial<WorkoutSet>): Promise<void> {
  await editWorkout(id, (w) => {
    Object.assign(w.exercises[exercise].sets[set], patch);
  });
}

/** Ticking a set off starts the rest timer. */
export async function toggleSet(id: string, exercise: number, set: number, restSeconds: number): Promise<void> {
  await editWorkout(id, (w) => {
    const s = w.exercises[exercise].sets[set];
    s.done = !s.done;
    if (s.done) w.restUntil = Date.now() + restSeconds * 1000;
    else delete w.restUntil;
  });
}

export async function addSet(id: string, exercise: number): Promise<void> {
  await editWorkout(id, (w) => {
    const { sets, exercise: e } = w.exercises[exercise];
    sets.push(...prefillSets(1, sets.slice(-1), e.isTimed));
  });
}

export async function removeLastSet(id: string, exercise: number): Promise<void> {
  await editWorkout(id, (w) => {
    if (w.exercises[exercise].sets.length > 1) w.exercises[exercise].sets.pop();
  });
}

export async function extendRest(id: string, seconds: number): Promise<void> {
  await editWorkout(id, (w) => {
    if (w.restUntil) w.restUntil += seconds * 1000;
  });
}

export async function skipRest(id: string): Promise<void> {
  await editWorkout(id, (w) => {
    delete w.restUntil;
  });
}

/** Stores the done sets and checks off the linked habit. False when no set was done. */
export async function completeWorkout(id: string): Promise<boolean> {
  return db.transaction('rw', db.workouts, db.habits, db.meta, async () => {
    const w = await db.workouts.get(id);
    const finished = w && finishWorkout(w, Date.now());
    if (!finished) return false;
    await db.workouts.put(finished);
    const habitId = (await db.meta.get(LINKED_HABIT_KEY))?.value;
    const habit = habitId ? await db.habits.get(habitId) : undefined;
    if (habit) await setEntry(habit.id, finished.date, habit.target);
    return true;
  });
}

export const deleteWorkout = (id: string): Promise<Undo> => deleteRow(db.workouts, id);
