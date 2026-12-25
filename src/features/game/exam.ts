// Rank exam: a new rank needs its level and one strong week. Pure functions on top of the XP
// events and boss fights, nothing is stored.
import { addDays, type DateKey, dateKey, keyToDate } from '../habits/lib.ts';
import { type BossFight, mondayOf } from './boss.ts';
import { type AreaId, type EventKind, overallLevel, RANKS, type XpEvent } from './engine.ts';

export type Rank = (typeof RANKS)[number];

interface Goal {
  label: string;
  /** `boss`: the weekly boss of that week is beaten. */
  kind: EventKind | 'boss';
  needed: number;
}

const goal = (kind: Goal['kind'], needed: number, label: string): Goal => ({ kind, needed, label });

/**
 * One exam per rank step. Never more than five perfect days: with habits planned from Monday to
 * Friday only, a week has no more. Food is left out on purpose, eating must not decide a rank.
 */
export const EXAMS: Record<Exclude<Rank['rank'], 'E'>, Goal[]> = {
  D: [goal('training', 3, 'Trainings'), goal('perfect', 4, 'Perfekte Tage')],
  C: [goal('training', 3, 'Trainings'), goal('perfect', 5, 'Perfekte Tage'), goal('bonus', 3, 'Tage mit Bonusquest')],
  B: [goal('training', 4, 'Trainings'), goal('perfect', 5, 'Perfekte Tage'), goal('review', 5, 'Tage mit Rückblick')],
  A: [goal('training', 4, 'Trainings'), goal('perfect', 5, 'Perfekte Tage'), goal('boss', 1, 'Wochenboss besiegt')],
  S: [goal('training', 5, 'Trainings'), goal('perfect', 5, 'Perfekte Tage'), goal('boss', 1, 'Wochenboss besiegt')],
};

export interface GoalProgress {
  label: string;
  /** Distinct days this week, never more than `needed`. */
  done: number;
  needed: number;
}

export interface RankState {
  rank: Rank;
  /** Day the current rank was passed; missing for the first rank. */
  passedOn?: DateKey;
  isPassedThisWeek: boolean;
  /** Missing once the highest rank is reached. `next.minLevel` is the level its exam needs. */
  next?: Rank;
  /** The level of the next rank was reached at some point; a later drop does not lock it again. */
  isUnlocked: boolean;
  /** Can be passed this week: unlocked, and no other exam was passed this week. */
  isOpen: boolean;
  /** This week's progress for the next exam; empty unless it is open. */
  goals: GoalProgress[];
  /** Last day of the current week. */
  weekEnd: DateKey;
}

const LADDER: Rank[] = [...RANKS].reverse();

/**
 * First day each rank's level was reached. A day counts as the app showed it on that day, before its
 * missed habits were charged on the next one. Otherwise an exam passed today could vanish tomorrow.
 */
function unlockDays(events: XpEvent[]): Map<Rank, DateKey> {
  const byDay = new Map<DateKey, XpEvent[]>();
  for (const e of [...events].reverse()) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);

  const apply = (xp: Partial<Record<AreaId, number>>, list: XpEvent[]) => {
    const next = { ...xp };
    for (const e of list) next[e.area] = Math.max(0, (next[e.area] ?? 0) + e.xp);
    return next;
  };
  const unlocked = new Map<Rank, DateKey>();
  let xp: Partial<Record<AreaId, number>> = {};
  for (const [day, list] of byDay) {
    const shown = apply(xp, list.filter((e) => e.kind !== 'missed'));
    const { level } = overallLevel(Object.values(shown).reduce((a, b) => a + b, 0));
    for (const r of LADDER) if (level >= r.minLevel && !unlocked.has(r)) unlocked.set(r, day);
    xp = apply(xp, list);
  }
  return unlocked;
}

/**
 * Current rank and the next exam. The whole week in which the level is reached counts, so nothing
 * done before is lost. At most one exam per week; a passed rank stays when the level drops.
 * `events` are newest first.
 */
export function computeRank({ events, fights, startDate, today }: {
  events: XpEvent[];
  fights: BossFight[];
  startDate: DateKey;
  today: DateKey;
}): RankState {
  const unlocked = unlockDays(events);
  const days = new Map<string, Set<DateKey>>();
  for (const e of events) {
    const key = `${mondayOf(e.date)} ${e.kind}`;
    days.set(key, (days.get(key) ?? new Set()).add(e.date));
  }
  const bossDays = new Map(fights.map((f) => [f.from, f.beatenOn]));
  /** Days that count for a goal, oldest first. */
  const daysFor = (week: DateKey, { kind }: Goal): DateKey[] => {
    if (kind !== 'boss') return [...(days.get(`${week} ${kind}`) ?? [])].sort();
    const beatenOn = bossDays.get(week);
    return beatenOn ? [beatenOn] : [];
  };
  const examOf = (r: Rank): Goal[] => (r.rank === 'E' ? [] : EXAMS[r.rank]);

  let step = 0;
  let passedOn: DateKey | undefined;
  const thisWeek = mondayOf(today);
  const weekEnd = dateKey(addDays(keyToDate(thisWeek), 6));
  for (let week = mondayOf(startDate); week <= today && step < LADDER.length - 1; week = dateKey(addDays(keyToDate(week), 7))) {
    const next = LADDER[step + 1];
    const reached = unlocked.get(next);
    if (!reached || mondayOf(reached) > week) continue;
    const doneOn = examOf(next).map((g) => daysFor(week, g)[g.needed - 1]);
    if (doneOn.some((d) => !d)) continue;
    // The last missing piece may have been the level itself.
    passedOn = [...doneOn, ...(mondayOf(reached) === week ? [reached] : [])].sort().at(-1);
    step++;
  }

  const next = LADDER[step + 1];
  const isPassedThisWeek = passedOn !== undefined && mondayOf(passedOn) === thisWeek;
  const isUnlocked = next !== undefined && unlocked.has(next);
  const isOpen = isUnlocked && !isPassedThisWeek;
  return {
    rank: LADDER[step],
    ...(passedOn && { passedOn }),
    isPassedThisWeek,
    ...(next && { next }),
    isUnlocked,
    isOpen,
    goals: isOpen ? examOf(next).map((g) => ({ label: g.label, done: Math.min(g.needed, daysFor(thisWeek, g).length), needed: g.needed })) : [],
    weekEnd,
  };
}
