// Pure fitness helpers: no React, no storage.
import type { TrainingDay } from '../game/engine.ts';
import { type DateKey, keyToDate } from '../habits/lib.ts';

export type Muscle = 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'core';

export const MUSCLES: { id: Muscle; label: string; color: string }[] = [
  { id: 'chest', label: 'Brust', color: '#ef4444' },
  { id: 'back', label: 'Rücken', color: '#3b82f6' },
  { id: 'shoulders', label: 'Schultern', color: '#f59e0b' },
  { id: 'arms', label: 'Arme', color: '#a855f7' },
  { id: 'legs', label: 'Beine', color: '#22c55e' },
  { id: 'core', label: 'Bauch', color: '#14b8a6' },
];

export interface Exercise {
  id: string;
  name: string;
  muscle: Muscle;
  /** Key of the pictogram in ExerciseIcon. */
  movement: string;
  /** Held for time: the reps field counts seconds. */
  isTimed?: boolean;
}

export interface PlanItem {
  exerciseId: string;
  sets: number;
}

export interface Plan {
  id: string;
  name: string;
  items: PlanItem[];
  createdAt: number;
}

export interface WorkoutSet {
  kg: number;
  reps: number;
  done: boolean;
}

export interface WorkoutExercise {
  /** Copied from the exercise, so history survives deleting a custom one. */
  exercise: Exercise;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  /** Plan it was started from; missing for free workouts. */
  planId?: string;
  name: string;
  date: DateKey;
  startedAt: number;
  /** Missing while the workout is running. */
  finishedAt?: number;
  /** End of the current rest, in epoch ms. */
  restUntil?: number;
  exercises: WorkoutExercise[];
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

const finishedOldestFirst = (workouts: Workout[]) =>
  workouts.filter((w) => w.finishedAt).sort((a, b) => a.startedAt - b.startedAt);

/** Sets of the most recent finished workout that contains the exercise. */
export function lastSets(workouts: Workout[], exerciseId: string): WorkoutSet[] {
  for (const w of finishedOldestFirst(workouts).reverse()) {
    const sets = w.exercises.filter((e) => e.exercise.id === exerciseId).flatMap((e) => e.sets);
    if (sets.length) return sets;
  }
  return [];
}

/** Open sets for a new workout, prefilled with last time's values. */
export function prefillSets(count: number, last: WorkoutSet[], isTimed = false): WorkoutSet[] {
  const fallback = { kg: 0, reps: isTimed ? 30 : 10 };
  return Array.from({ length: count }, (_, i) => {
    const { kg, reps } = last[i] ?? last[last.length - 1] ?? fallback;
    return { kg, reps, done: false };
  });
}

/** Keeps only what was really done; null when nothing was. */
export function finishWorkout(w: Workout, now: number): Workout | null {
  const exercises = w.exercises
    .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done && s.reps > 0) }))
    .filter((e) => e.sets.length);
  if (!exercises.length) return null;
  const { restUntil: _rest, ...rest } = w;
  return { ...rest, exercises, finishedAt: now };
}

/** Plans in training order: never done first, then the one that was longest ago. */
export function nextPlans(plans: Plan[], workouts: Workout[]): Plan[] {
  const last = (p: Plan) => Math.max(0, ...workouts.filter((w) => w.planId === p.id).map((w) => w.startedAt));
  return [...plans].sort((a, b) => last(a) - last(b));
}

// ── records ──────────────────────────────────────────────────────────────────
/** Estimated one-rep max (Epley). */
export function oneRepMax({ kg, reps }: Pick<WorkoutSet, 'kg' | 'reps'>): number {
  return reps <= 1 ? kg * reps : kg * (1 + reps / 30);
}

function bestSet(sets: WorkoutSet[], isWeighted: boolean): WorkoutSet | undefined {
  const score = (s: WorkoutSet) => (isWeighted ? oneRepMax(s) : s.reps);
  return sets
    .filter((s) => s.kg > 0 === isWeighted)
    .reduce<WorkoutSet | undefined>((best, s) => (!best || score(s) > score(best) ? s : best), undefined);
}

export interface PersonalRecord {
  workoutId: string;
  date: DateKey;
  exercise: Exercise;
  set: WorkoutSet;
}

/**
 * Every beaten record, oldest first, at most one per exercise and workout. Weighted and
 * unweighted sets have separate records; the first session is only the baseline.
 */
export function findRecords(workouts: Workout[]): PersonalRecord[] {
  const best = new Map<string, WorkoutSet>();
  const records: PersonalRecord[] = [];
  for (const w of finishedOldestFirst(workouts)) {
    const byExercise = new Map<string, WorkoutExercise>();
    for (const e of w.exercises) {
      const seen = byExercise.get(e.exercise.id);
      byExercise.set(e.exercise.id, { exercise: e.exercise, sets: [...(seen?.sets ?? []), ...e.sets] });
    }
    for (const { exercise, sets } of byExercise.values()) {
      let record: WorkoutSet | undefined;
      for (const isWeighted of [false, true]) {
        const top = bestSet(sets, isWeighted);
        if (!top) continue;
        const key = `${exercise.id}:${isWeighted}`;
        const before = best.get(key);
        const isBetter = before && (isWeighted ? oneRepMax(top) > oneRepMax(before) : top.reps > before.reps);
        if (isBetter) record = top;
        if (!before || isBetter) best.set(key, top);
      }
      if (record) records.push({ workoutId: w.id, date: w.date, exercise, set: record });
    }
  }
  return records;
}

/** Best set ever: the heaviest estimate, or most reps when never done with weight. */
export function bestEver(workouts: Workout[], exerciseId: string): WorkoutSet | undefined {
  const sets = finishedOldestFirst(workouts)
    .flatMap((w) => w.exercises)
    .filter((e) => e.exercise.id === exerciseId)
    .flatMap((e) => e.sets);
  return bestSet(sets, true) ?? bestSet(sets, false);
}

/** What the leveling engine needs to know: one row per day with a finished workout. */
export function trainingDays(workouts: Workout[]): TrainingDay[] {
  const days = new Map<DateKey, TrainingDay>();
  for (const w of finishedOldestFirst(workouts)) {
    if (!days.has(w.date)) days.set(w.date, { date: w.date, label: w.name, records: [] });
  }
  for (const r of findRecords(workouts)) days.get(r.date)?.records.push(r.exercise.name);
  return [...days.values()];
}

// ── formatting ───────────────────────────────────────────────────────────────
export const formatKg = (kg: number) => `${kg.toLocaleString('de-DE', { maximumFractionDigits: 2 })} kg`;

export function formatSet(s: WorkoutSet, isTimed = false): string {
  const unit = isTimed ? 'Sek.' : 'Wdh.';
  return s.kg > 0 ? `${formatKg(s.kg)} × ${s.reps}${isTimed ? ' Sek.' : ''}` : `${s.reps} ${unit}`;
}

/** "60 kg × 10, 10, 8 · 62,5 kg × 6": neighbours with the same weight share it. */
export function formatSets(sets: WorkoutSet[], isTimed = false): string {
  const groups: { kg: number; reps: number[] }[] = [];
  for (const s of sets) {
    const prev = groups[groups.length - 1];
    if (prev && prev.kg === s.kg) prev.reps.push(s.reps);
    else groups.push({ kg: s.kg, reps: [s.reps] });
  }
  return groups
    .map(({ kg, reps }) => {
      const list = reps.join(', ');
      if (kg > 0) return `${formatKg(kg)} × ${list}${isTimed ? ' Sek.' : ''}`;
      return `${list} ${isTimed ? 'Sek.' : 'Wdh.'}`;
    })
    .join(' · ');
}

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0');
  return `${h ? `${h}:` : ''}${mm}:${String(s % 60).padStart(2, '0')}`;
}

export function volume(w: Workout): number {
  return w.exercises.flatMap((e) => (e.exercise.isTimed ? [] : e.sets)).reduce((sum, s) => sum + s.kg * s.reps, 0);
}

export const countSets = (n: number) => `${n} ${n === 1 ? 'Satz' : 'Sätze'}`;

export const formatDay = (date: DateKey) =>
  keyToDate(date).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });

/** "48:10 min · 12 Sätze · 5.400 kg bewegt" */
export function workoutSummary(w: Workout): string {
  const ms = (w.finishedAt ?? w.startedAt) - w.startedAt;
  // From an hour on the clock reads h:mm:ss.
  const parts = [`${formatClock(ms)} ${ms > 3_599_000 ? 'h' : 'min'}`, countSets(w.exercises.reduce((n, e) => n + e.sets.length, 0))];
  if (volume(w) > 0) parts.push(`${formatKg(Math.round(volume(w)))} bewegt`);
  return parts.join(' · ');
}
