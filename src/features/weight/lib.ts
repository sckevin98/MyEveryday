// Pure weight helpers: no React, no storage.
import { addDays, type DateKey, dateKey, keyToDate } from '../habits/lib.ts';

export interface WeightEntry {
  date: DateKey;
  kg: number;
}

export interface TrendPoint extends WeightEntry {
  trend: number;
}

const DAY = 86_400_000;
export const dayNumber = (date: DateKey) => Math.round(keyToDate(date).getTime() / DAY);

/**
 * Exponentially smoothed weight, 10 % per day. Daily swings are mostly water; after a longer
 * gap the new value weighs more, as if the days between had been logged.
 */
export function withTrend(entries: WeightEntry[]): TrendPoint[] {
  const points: TrendPoint[] = [];
  for (const e of [...entries].sort((a, b) => a.date.localeCompare(b.date))) {
    const prev = points[points.length - 1];
    const share = prev ? 1 - 0.9 ** (dayNumber(e.date) - dayNumber(prev.date)) : 1;
    points.push({ ...e, trend: prev ? prev.trend + share * (e.kg - prev.trend) : e.kg });
  }
  return points;
}

/** Points of the last `days` days; all of them without a limit. */
export function lastDays<T extends WeightEntry>(points: T[], today: DateKey, days?: number): T[] {
  if (!days) return points;
  const from = dateKey(addDays(keyToDate(today), -days));
  return points.filter((p) => p.date >= from);
}

/** Three to six round axis values that enclose the data. */
export function axisTicks(min: number, max: number): number[] {
  const span = Math.max(max - min, 1);
  const step = [0.5, 1, 2, 5, 10, 20, 50].find((s) => span / s <= 4) ?? 100;
  const first = Math.floor(min / step) * step;
  const ticks = [first];
  while (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks.length > 1 ? ticks : [first, first + step];
}

export const formatWeight = (kg: number) => `${kg.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg`;

export function formatChange(kg: number): string {
  const rounded = Math.round(kg * 10) / 10;
  if (rounded === 0) return 'unverändert';
  return `${rounded > 0 ? '+' : '−'}${formatWeight(Math.abs(rounded))}`;
}
