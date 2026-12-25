import { describe, expect, test } from 'vitest';
import type { XpEvent } from './engine.ts';
import { computeStreak } from './streak.ts';

const ev = (day: number, xp = 10): XpEvent => ({ date: `2026-12-${day}`, xp, area: 'mind', kind: xp > 0 ? 'habit' : 'missed', label: 'x' });
const run = (days: number[], today: number) => computeStreak(days.map((d) => ev(d)), '2026-12-14', `2026-12-${today}`);

// 2026-12-14 and 2026-12-21 are Mondays.
describe('streak', () => {
  test('counts active days, today may still be open', () => {
    expect(run([14, 15, 16], 16)).toMatchObject({ days: 3, best: 3, isActiveToday: true, isShielded: true });
    expect(run([14, 15, 16], 17)).toMatchObject({ days: 3, best: 3, isActiveToday: false, isShielded: true });
  });

  test('one empty day per week is forgiven, the second ends it', () => {
    expect(run([14, 16], 16)).toMatchObject({ days: 2, isShielded: false });
    expect(run([14, 16, 18], 18)).toMatchObject({ days: 1, best: 2, isShielded: false });
  });

  test('knows the length on every active day', () => {
    expect([...run([14, 16, 18], 18).byDay.values()]).toEqual([1, 2, 1]);
  });

  test('a new week forgives again', () => {
    expect(run([14, 16, 17, 18, 19, 20, 22], 22)).toMatchObject({ days: 7, isShielded: false });
    expect(run([14, 16, 17, 18, 19, 20, 21], 21)).toMatchObject({ days: 7, isShielded: true });
  });

  test('empty days before the first deed cost nothing, a missed habit is no deed', () => {
    expect(run([17], 17)).toMatchObject({ days: 1, isShielded: true });
    expect(computeStreak([ev(14, -15)], '2026-12-14', '2026-12-15')).toMatchObject({ days: 0, isActiveToday: false });
  });
});
