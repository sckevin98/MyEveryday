// The flame in the header: days in a row with at least one good deed. Pure function, nothing is stored.
import { addDays, type DateKey, dateKey, keyToDate, weekdayIndex } from '../habits/lib.ts';
import type { XpEvent } from './engine.ts';

export interface Streak {
  /** Active days; a forgiven day keeps the streak but does not count. */
  days: number;
  best: number;
  isActiveToday: boolean;
  /** This week's forgiven day is still unused. */
  isShielded: boolean;
}

/**
 * A day counts with any XP earned. One empty day per week (Monday to Sunday) is forgiven, a second
 * one ends the streak. Today is never held against the user, it is not over yet.
 */
export function computeStreak(events: XpEvent[], startDate: DateKey, today: DateKey): Streak & { byDay: Map<DateKey, number> } {
  const active = new Set(events.filter((e) => e.xp > 0).map((e) => e.date));
  let days = 0;
  let best = 0;
  let isShielded = true;
  /** Length of the streak at the end of each active day. */
  const byDay = new Map<DateKey, number>();
  for (let d = keyToDate(startDate); dateKey(d) <= today; d = addDays(d, 1)) {
    if (weekdayIndex(d) === 0) isShielded = true;
    if (active.has(dateKey(d))) {
      best = Math.max(best, ++days);
      byDay.set(dateKey(d), days);
    }
    else if (dateKey(d) === today || days === 0) continue;
    else if (isShielded) isShielded = false;
    else days = 0;
  }
  return { days, best, isActiveToday: active.has(today), isShielded, byDay };
}
