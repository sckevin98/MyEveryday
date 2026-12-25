import { describe, expect, test } from 'vitest';
import type { BossFight } from './boss.ts';
import type { EventKind, XpEvent } from './engine.ts';
import { computeRank, EXAMS } from './exam.ts';

const ev = (date: string, kind: EventKind, xp = 0): XpEvent => ({ date, kind, xp, area: 'strength', label: 'x' });
/** `count` days in a row from `day` of December 2026 on. */
const days = (day: number, count: number, kind: EventKind) => Array.from({ length: count }, (_, i) => ev(`2026-12-${String(day + i).padStart(2, '0')}`, kind));
/** Everything exam D asks for, from a Monday on: done on Thursday. */
const examD = (monday: number) => [...days(monday, 3, 'training'), ...days(monday, 4, 'perfect')];
const examC = (monday: number) => [...days(monday, 3, 'training'), ...days(monday, 5, 'perfect'), ...days(monday, 3, 'bonus')];

const START = '2026-12-07'; // a Monday, like the 14th and the 21st
/** Sorted here because the engine lists events newest first. */
const run = (events: XpEvent[], today: string, fights: BossFight[] = []) =>
  computeRank({ events: [...events].sort((a, b) => a.date.localeCompare(b.date)).reverse(), fights, startDate: START, today });

const LEVEL_5 = 700;
const LEVEL_10 = 2700;

describe('rank exam', () => {
  test('is locked until the level is reached, however good the week was', () => {
    const s = run([ev(START, 'habit', LEVEL_5 - 1), ...examD(7)], '2026-12-13');
    expect(s).toMatchObject({ rank: { rank: 'E' }, next: { rank: 'D', minLevel: 5 }, isOpen: false, goals: [] });
  });

  test('shows progress while open and is passed on the day of the last goal', () => {
    const events = [ev(START, 'habit', LEVEL_5), ...examD(7)];
    const before = run(events.filter((e) => e.date < '2026-12-10'), '2026-12-10');
    expect(before).toMatchObject({ rank: { rank: 'E' }, isOpen: true, weekEnd: '2026-12-13' });
    expect(before.goals.map((g) => [g.done, g.needed])).toEqual([[3, 3], [3, 4]]);
    expect(run(events, '2026-12-10')).toMatchObject({ rank: { rank: 'D' }, passedOn: '2026-12-10', isPassedThisWeek: true, isOpen: false });
  });

  test('the whole week counts in which the level is reached, earlier weeks do not', () => {
    const reached = ev('2026-12-20', 'habit', LEVEL_5);
    expect(run([...examD(14), reached], '2026-12-20')).toMatchObject({ rank: { rank: 'D' }, passedOn: '2026-12-20' });
    expect(run([...examD(7), reached], '2026-12-20').rank.rank).toBe('E');
  });

  test('goals split over two weeks do not add up', () => {
    const events = [ev(START, 'habit', LEVEL_5), ...days(7, 3, 'training'), ...days(14, 4, 'perfect')];
    const s = run(events, '2026-12-17');
    expect(s.rank.rank).toBe('E');
    expect(s.goals.map((g) => g.done)).toEqual([0, 4]);
  });

  test('at most one exam per week', () => {
    const events = [ev(START, 'habit', LEVEL_10), ...examC(7)];
    expect(run(events, '2026-12-13')).toMatchObject({ rank: { rank: 'D' }, next: { rank: 'C' }, isUnlocked: true, isOpen: false });
    expect(run(events, '2026-12-14')).toMatchObject({ rank: { rank: 'D' }, isPassedThisWeek: false, isOpen: true });
    expect(run([...events, ...examC(14)], '2026-12-18').rank.rank).toBe('C');
  });

  test('a passed rank stays when the level drops, also through habits missed on the same day', () => {
    const passed = [ev(START, 'habit', LEVEL_5), ...examD(7)];
    expect(run([...passed, ev('2026-12-15', 'missed', -600)], '2026-12-16').rank.rank).toBe('D');
    // Charged on Friday for the Thursday on which both the level and the last goal were reached.
    const sameDay = [ev('2026-12-10', 'missed', -15), ev('2026-12-10', 'habit', LEVEL_5), ...examD(7), ev('2026-12-10', 'missed', -15)];
    expect(run(sameDay, '2026-12-11').rank.rank).toBe('D');
  });

  test('the boss of the same week counts for rank A, and S ends the ladder', () => {
    const week = (monday: number) => [...days(monday, 5, 'training'), ...days(monday, 5, 'perfect'), ...days(monday, 5, 'bonus'), ...days(monday, 5, 'review')];
    const events = [ev('2026-11-02', 'habit', 1_000_000), ...week(7), ...week(14), ...week(21)];
    const january = [4, 11].flatMap((m) => week(m).map((e) => ({ ...e, date: e.date.replace('2026-12', '2027-01') })));
    const fight = (from: string): BossFight => ({ boss: { id: 'b', name: 'b', weakness: 'mind' }, from, to: from, maxHp: 1, hp: 0, crits: 0, dealt: 1, beatenOn: from });
    const all = [...events, ...january];
    expect(run(all, '2027-01-17').rank.rank).toBe('B');
    const s = run(all, '2027-01-17', [fight('2027-01-04'), fight('2027-01-11')]);
    expect(s).toMatchObject({ rank: { rank: 'S' }, isOpen: false, goals: [] });
    expect(s.next).toBeUndefined();
  });

  test('no exam asks for food', () => {
    expect(Object.values(EXAMS).flat().map((g) => g.kind)).not.toContain('food');
  });
});
