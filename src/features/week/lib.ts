// Pure week review: no React, no storage.
import { findRecords, volume, type Workout } from '../fitness/lib.ts';
import type { XpEvent } from '../game/engine.ts';
import { addDays, type DateKey, type Habit, keyToDate, weekdayIndex } from '../habits/lib.ts';
import { type DiaryEntry, type Goal, nutritionDays, sumNutrients } from '../nutrition/lib.ts';
import type { PlanEntry, Review } from '../planner/lib.ts';

export interface WeekInput {
  habits: Habit[];
  workouts: Workout[];
  diary: DiaryEntry[];
  goals: Goal[];
  tasks: PlanEntry[];
  reviews: Review[];
  /** Everything solved in any game. */
  games: { date: DateKey }[];
  /** Knowledge cards read per day. */
  cardsRead: Record<DateKey, number>;
  events: XpEvent[];
  today: DateKey;
}

export interface WeekStats {
  xp: number;
  trainings: number;
  volumeKg: number;
  records: number;
  habitsDone: number;
  habitsDue: number;
  /** Average of the days with at least one entry; undefined without any. */
  avgKcal?: number;
  proteinDays: number;
  tasksDone: number;
  games: number;
  cardsRead: number;
  gratitude: string[];
}

/** `week` holds the seven days of one week. */
export function weekStats(week: DateKey[], input: WeekInput): WeekStats {
  const days = new Set(week);
  const workouts = input.workouts.filter((w) => w.finishedAt && days.has(w.date));
  const diary = input.diary.filter((e) => days.has(e.date));
  const foodDays = new Set(diary.map((e) => e.date)).size;

  let habitsDone = 0;
  let habitsDue = 0;
  for (const date of week) {
    if (date > input.today) continue;
    const d = keyToDate(date);
    for (const h of input.habits) {
      if (h.archived || h.createdAt >= addDays(d, 1).getTime() || !h.schedule.includes(weekdayIndex(d))) continue;
      habitsDue++;
      if ((h.entries[date] || 0) >= h.target) habitsDone++;
    }
  }

  return {
    xp: input.events.filter((e) => days.has(e.date)).reduce((sum, e) => sum + e.xp, 0),
    trainings: workouts.length,
    volumeKg: workouts.reduce((sum, w) => sum + volume(w), 0),
    records: findRecords(input.workouts).filter((r) => days.has(r.date)).length,
    habitsDone,
    habitsDue,
    avgKcal: foodDays ? sumNutrients(diary).kcal / foodDays : undefined,
    proteinDays: nutritionDays(diary, input.goals).filter((d) => d.isProteinMet).length,
    tasksDone: input.tasks.filter((t) => days.has(t.date) && t.done && !t.ref).length,
    games: input.games.filter((p) => days.has(p.date)).length,
    cardsRead: week.reduce((sum, d) => sum + (input.cardsRead[d] ?? 0), 0),
    gratitude: input.reviews.filter((r) => days.has(r.date) && r.gratitude).sort((a, b) => a.date.localeCompare(b.date)).map((r) => r.gratitude),
  };
}
