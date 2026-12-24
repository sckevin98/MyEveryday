// Pure planner helpers: no React, no storage.
import type { PlannerDay } from '../game/engine.ts';
import { addDays, type DateKey, dateKey, keyToDate, weekdayIndex } from '../habits/lib.ts';

export interface PlanEntry {
  id: string;
  date: DateKey;
  /** For habit and training entries only a fallback, in case the source gets deleted. */
  title: string;
  /** Minutes after midnight; missing means "sometime that day". */
  time?: number;
  /** Minutes. */
  duration: number;
  isImportant: boolean;
  /** Tasks only: habit and training entries read their state from the source. */
  done: boolean;
  ref?: { kind: 'habit' | 'plan'; id: string };
}

/** Look back at one day, filled in on the day after. */
export interface Review {
  /** The day looked back at. */
  date: DateKey;
  /** The day it was filled in; that day gets the XP. */
  filledOn: DateKey;
  answers: Record<string, boolean>;
  gratitude: string;
}

export const REVIEW_QUESTIONS = [
  { id: 'energy', label: 'Hattest du genug Energie?' },
  { id: 'focus', label: 'Konntest du dich gut konzentrieren?' },
  { id: 'rest', label: 'Hast du dir eine echte Pause gegönnt?' },
  { id: 'people', label: 'Hattest du Zeit für jemanden, der dir wichtig ist?' },
];

export const DURATIONS = [30, 45, 60, 90, 120, 180, 240, 480];

export const formatDuration = (min: number) =>
  min < 60 ? `${min} Min.` : `${(min / 60).toLocaleString('de-DE')} Std.`;

export function formatTime(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}

export function parseTime(text: string | undefined): number | undefined {
  const m = /^(\d{1,2}):(\d{2})/.exec(text ?? '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : undefined;
}

/** The seven days, Monday first, of the week that contains `date`. */
export function weekOf(date: DateKey): DateKey[] {
  const d = keyToDate(date);
  const monday = addDays(d, -weekdayIndex(d));
  return Array.from({ length: 7 }, (_, i) => dateKey(addDays(monday, i)));
}

export const shiftDay = (date: DateKey, days: number) => dateKey(addDays(keyToDate(date), days));

/** Timed entries by start, then the ones without a time; important first within a tie. */
export function sortEntries(entries: PlanEntry[]): PlanEntry[] {
  return [...entries].sort(
    (a, b) => (a.time ?? Infinity) - (b.time ?? Infinity) || Number(b.isImportant) - Number(a.isImportant) || a.id.localeCompare(b.id),
  );
}

/** Unfinished tasks from days before `today`. Habits and trainings are not carried over. */
export const overdueTasks = (entries: PlanEntry[], today: DateKey) =>
  entries.filter((e) => e.date < today && !e.done && !e.ref);

export interface Placed {
  entry: PlanEntry;
  start: number;
  end: number;
  /** Overlapping entries share the width: this one is column `col` of `cols`. */
  col: number;
  cols: number;
}

/** Puts overlapping entries next to each other. */
export function layoutDay(entries: PlanEntry[]): Placed[] {
  const placed: Placed[] = [];
  let group: Placed[] = [];
  let groupEnd = -1;
  const closeGroup = () => {
    const cols = Math.max(0, ...group.map((p) => p.col + 1));
    for (const p of group) p.cols = cols;
    placed.push(...group);
    group = [];
  };
  for (const entry of sortEntries(entries)) {
    if (entry.time === undefined) continue;
    const start = entry.time;
    const end = Math.min(24 * 60, start + entry.duration);
    if (start >= groupEnd) closeGroup();
    let col = 0;
    while (group.some((p) => p.col === col && p.end > start)) col++;
    group.push({ entry, start, end, col, cols: 1 });
    groupEnd = Math.max(groupEnd, end);
  }
  closeGroup();
  return placed;
}

/** Hours the timeline shows: the configured range, widened so no entry is cut off. */
export function visibleHours(from: number, to: number, placed: Placed[]): { from: number; to: number } {
  return {
    from: Math.min(from, ...placed.map((p) => Math.floor(p.start / 60))),
    to: Math.max(to, ...placed.map((p) => Math.ceil(p.end / 60))),
  };
}

/** What the leveling engine needs: done tasks per day and the days a review was filled in. */
export function plannerDays(entries: PlanEntry[], reviews: Review[]): PlannerDay[] {
  const days = new Map<DateKey, PlannerDay>();
  const day = (date: DateKey) => {
    const d = days.get(date) ?? { date, tasks: [], isReviewed: false };
    days.set(date, d);
    return d;
  };
  for (const e of sortEntries(entries)) if (e.done && !e.ref) day(e.date).tasks.push(e.title);
  for (const r of reviews) day(r.filledOn).isReviewed = true;
  return [...days.values()];
}
