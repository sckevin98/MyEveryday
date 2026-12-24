import { describe, expect, test } from 'vitest';
import { axisTicks, formatChange, lastDays, withTrend } from './lib.ts';

describe('weight', () => {
  test('trend starts at the first value and follows slowly', () => {
    const p = withTrend([{ date: '2026-12-02', kg: 82 }, { date: '2026-12-01', kg: 80 }]);
    expect(p.map((x) => x.date)).toEqual(['2026-12-01', '2026-12-02']);
    expect(p[0].trend).toBe(80);
    expect(p[1].trend).toBeCloseTo(80.2);
  });
  test('after a gap the new value counts more', () => {
    expect(withTrend([{ date: '2026-12-01', kg: 80 }, { date: '2026-12-31', kg: 82 }])[1].trend).toBeGreaterThan(81.9);
  });
  test('range filter includes the first day', () => {
    const list = [{ date: '2026-11-23', kg: 1 }, { date: '2026-11-24', kg: 1 }, { date: '2026-12-24', kg: 1 }];
    expect(lastDays(list, '2026-12-24', 30)).toHaveLength(2);
    expect(lastDays(list, '2026-12-24')).toHaveLength(3);
  });
  test('axis encloses the data, also for equal values', () => {
    expect(axisTicks(79.6, 82.1)).toEqual([79, 80, 81, 82, 83]);
    const t = axisTicks(80, 80);
    expect(t[0]).toBeLessThanOrEqual(80);
    expect(t.length).toBeGreaterThan(1);
  });
  test('change', () => {
    expect(formatChange(-0.62)).toBe('−0,6 kg');
    expect(formatChange(0.04)).toBe('unverändert');
  });
});
