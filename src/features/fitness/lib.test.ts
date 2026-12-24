import { describe, expect, test } from 'vitest';
import { EXERCISES } from './exercises.ts';
import { PICTOGRAMS } from './pictograms.ts';
import {
  bestEver, type Exercise, findRecords, finishWorkout, formatClock, formatSets, lastSets, nextPlans, prefillSets,
  trainingDays, type Workout, type WorkoutSet, workoutSummary,
} from './lib.ts';

const bench: Exercise = { id: 'bench', name: 'Bankdrücken', muscle: 'chest', movement: 'bench' };
const set = (kg: number, reps: number, done = true): WorkoutSet => ({ kg, reps, done });
const workout = (day: number, sets: WorkoutSet[], over: Partial<Workout> = {}): Workout => ({
  id: `w${day}`, name: 'Push', date: `2026-03-0${day}`, startedAt: day * 1000, finishedAt: day * 1000 + 500,
  exercises: [{ exercise: bench, sets }], ...over,
});

describe('catalog', () => {
  test('ids are unique and every movement has a pictogram', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    expect(EXERCISES.filter((e) => !(e.movement in PICTOGRAMS))).toEqual([]);
  });
});

describe('prefill', () => {
  test('uses the latest finished workout and ignores the running one', () => {
    const all = [workout(2, [set(60, 8)]), workout(1, [set(50, 8)]), workout(3, [set(99, 1)], { finishedAt: undefined })];
    expect(lastSets(all, 'bench')).toEqual([set(60, 8)]);
  });
  test('repeats the last known set and falls back to defaults', () => {
    expect(prefillSets(3, [set(60, 10), set(62.5, 8)])).toEqual([set(60, 10, false), set(62.5, 8, false), set(62.5, 8, false)]);
    expect(prefillSets(1, [])).toEqual([set(0, 10, false)]);
  });
});

describe('finishWorkout', () => {
  test('drops open sets, and the rest timer', () => {
    const w = finishWorkout(workout(1, [set(60, 10), set(60, 10, false)], { finishedAt: undefined, restUntil: 5 }), 9000);
    expect(w?.exercises[0].sets).toEqual([set(60, 10)]);
    expect(w?.finishedAt).toBe(9000);
    expect(w).not.toHaveProperty('restUntil');
  });
  test('is null when no set was done', () => {
    expect(finishWorkout(workout(1, [set(60, 10, false)]), 9000)).toBeNull();
  });
});

test('nextPlans puts the plan first that was trained longest ago', () => {
  const plan = (id: string) => ({ id, name: id, items: [], createdAt: 0 });
  const done = [workout(1, [], { planId: 'a' }), workout(3, [], { planId: 'b' }), workout(4, [], { planId: 'a' })];
  expect(nextPlans([plan('a'), plan('b'), plan('new')], done).map((p) => p.id)).toEqual(['new', 'b', 'a']);
});

describe('records', () => {
  test('the first session is the baseline, only real improvements count', () => {
    const r = findRecords([workout(1, [set(60, 10)]), workout(2, [set(60, 10)]), workout(3, [set(60, 11), set(62.5, 11)])]);
    expect(r.map((x) => [x.date, x.set.kg])).toEqual([['2026-03-03', 62.5]]);
  });
  test('weighted and bodyweight sets are not compared with each other', () => {
    expect(findRecords([workout(1, [set(0, 12)]), workout(2, [set(20, 5)])])).toEqual([]);
    expect(findRecords([workout(1, [set(0, 12)]), workout(2, [set(0, 13)])])).toHaveLength(1);
  });
  test('bestEver prefers weighted sets', () => {
    expect(bestEver([workout(1, [set(0, 30), set(40, 5)])], 'bench')).toEqual(set(40, 5));
  });
  test('two workouts on one day are one training day', () => {
    const days = trainingDays([workout(1, [set(60, 5)]), workout(2, [set(60, 6)]), workout(3, [set(60, 7)], { date: '2026-03-02' })]);
    expect(days.map((d) => [d.date, d.records.length])).toEqual([['2026-03-01', 0], ['2026-03-02', 2]]);
  });
});

describe('formatting', () => {
  test('sets with the same weight are grouped', () => {
    expect(formatSets([set(60, 10), set(60, 8), set(62.5, 6)])).toBe('60 kg × 10, 8 · 62,5 kg × 6');
    expect(formatSets([set(0, 45)], true)).toBe('45 Sek.');
  });
  test('summary', () => {
    expect(workoutSummary(workout(1, [set(60, 10)], { startedAt: 0, finishedAt: 65_000 }))).toBe('1:05 min · 1 Satz · 600 kg bewegt');
    expect(workoutSummary(workout(1, [set(0, 5), set(0, 5)], { startedAt: 0, finishedAt: 3_600_000 }))).toBe('1:00:00 h · 2 Sätze');
  });
  test('clock', () => {
    expect(formatClock(90_000)).toBe('1:30');
    expect(formatClock(3_661_000)).toBe('1:01:01');
  });
});
