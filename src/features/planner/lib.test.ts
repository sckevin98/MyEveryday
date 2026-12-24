import { describe, expect, test } from 'vitest';
import { formatTime, layoutDay, overdueTasks, parseTime, type PlanEntry, plannerDays, visibleHours, weekOf } from './lib.ts';

const entry = (id: string, over: Partial<PlanEntry> = {}): PlanEntry => ({
  id, date: '2026-12-24', title: id, duration: 60, isImportant: false, done: false, ...over,
});

describe('planner', () => {
  test('time round trip', () => {
    expect(parseTime('08:05')).toBe(485);
    expect(formatTime(485)).toBe('08:05');
    expect(parseTime(undefined)).toBeUndefined();
  });

  test('week starts on Monday, also across the year end', () => {
    expect(weekOf('2027-01-03')[0]).toBe('2026-12-28');
    expect(weekOf('2026-12-28')[6]).toBe('2027-01-03');
  });

  test('overlapping entries share the width, touching ones do not', () => {
    const p = layoutDay([
      entry('a', { time: 480, duration: 120 }), entry('b', { time: 510, duration: 30 }),
      entry('c', { time: 540, duration: 60 }), entry('d', { time: 600 }), entry('free'),
    ]);
    expect(p.map((x) => [x.entry.id, x.col, x.cols])).toEqual([['a', 0, 2], ['b', 1, 2], ['c', 1, 2], ['d', 0, 1]]);
  });

  test('entries end at midnight at the latest and widen the visible hours', () => {
    const p = layoutDay([entry('late', { time: 1410, duration: 120 }), entry('early', { time: 290, duration: 30 })]);
    expect(p[1].end).toBe(1440);
    expect(visibleHours(6, 23, p)).toEqual({ from: 4, to: 24 });
    expect(visibleHours(6, 23, [])).toEqual({ from: 6, to: 23 });
  });

  test('only open tasks of earlier days are overdue', () => {
    const past = { date: '2026-12-23' };
    const list = [entry('open', past), entry('done', { ...past, done: true }), entry('habit', { ...past, ref: { kind: 'habit', id: 'h' } }), entry('today')];
    expect(overdueTasks(list, '2026-12-24').map((e) => e.id)).toEqual(['open']);
  });

  test('days for leveling: done tasks only, a review counts on the day it was filled in', () => {
    const days = plannerDays(
      [entry('a', { done: true }), entry('b'), entry('h', { done: true, ref: { kind: 'plan', id: 'p' } })],
      [{ date: '2026-12-22', filledOn: '2026-12-23', answers: {}, gratitude: '' }],
    );
    expect(days).toEqual([
      { date: '2026-12-24', tasks: ['a'], isReviewed: false },
      { date: '2026-12-23', tasks: [], isReviewed: true },
    ]);
  });
});
