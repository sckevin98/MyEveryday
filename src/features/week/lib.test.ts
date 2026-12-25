import { expect, test } from 'vitest';
import type { Habit } from '../habits/lib.ts';
import { weekOf } from '../planner/lib.ts';
import { weekStats } from './lib.ts';

test('week stats count only that week, and habits only up to today', () => {
  const habit: Habit = {
    id: 'h', name: 'Lesen', icon: '', color: '', category: 'Mind', target: 1, targetUnit: '', schedule: [0, 1, 2, 3, 4, 5, 6],
    entries: { '2026-12-21': 1, '2026-12-23': 1, '2026-12-20': 1 }, createdAt: 0,
  };
  const n = { kcal: 1000, protein: 80, carbs: 0, fat: 0 };
  const task = { title: 't', duration: 60, isImportant: false, done: true };
  const s = weekStats(weekOf('2026-12-24'), {
    habits: [habit],
    workouts: [],
    diary: [
      { id: '1', date: '2026-12-22', slot: 'lunch', name: 'a', createdAt: 0, nutrients: n },
      { id: '2', date: '2026-12-22', slot: 'dinner', name: 'a', createdAt: 0, nutrients: n },
      { id: '3', date: '2026-12-23', slot: 'dinner', name: 'a', createdAt: 0, nutrients: n },
    ],
    goals: [{ from: '2026-12-01', kcal: 2000, protein: 100 }],
    tasks: [{ ...task, id: 'a', date: '2026-12-24' }, { ...task, id: 'b', date: '2026-12-20' }],
    reviews: [{ date: '2026-12-22', filledOn: '2026-12-23', answers: {}, gratitude: 'Kaffee' }],
    games: [{ date: '2026-12-24' }, { date: '2026-12-20' }],
    cardsRead: { '2026-12-24': 6, '2026-12-22': 1, '2026-12-20': 5 },
    events: [
      { date: '2026-12-22', area: 'mind', xp: 10, kind: 'habit', label: '' },
      { date: '2026-12-23', area: 'mind', xp: -15, kind: 'missed', label: '' },
      { date: '2026-12-20', area: 'mind', xp: 99, kind: 'habit', label: '' },
    ],
    today: '2026-12-24',
  });
  expect(s).toMatchObject({ xp: -5, habitsDone: 2, habitsDue: 4, avgKcal: 1500, proteinDays: 1, tasksDone: 1, games: 1, cardsRead: 7, trainings: 0, gratitude: ['Kaffee'] });
});
