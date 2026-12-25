// Weekly and daily bosses: pure functions on top of the XP events, nothing is stored.
import { addDays, type DateKey, dateKey, keyToDate, weekdayIndex } from '../habits/lib.ts';
import type { AreaId, XpEvent } from './engine.ts';
import { computeStreak } from './streak.ts';
import { applyGear, collect, dailyDrop, epicOf, type EquipEntry, fullSet, gearOn, ignoredHeals, type Item, type OwnedItem, seeded, wornItems } from './loot.ts';

export interface Boss {
  /** Also the file name of the picture in src/assets/bosses/. */
  id: string;
  name: string;
  weakness: AreaId;
}

/** Order of appearance; neighbours have different weaknesses so every week feels different. */
export const BOSSES: Boss[] = [
  { id: 'shadow-wolf', name: 'Schattenwolf', weakness: 'strength' },
  { id: 'mist-witch', name: 'Nebelhexe', weakness: 'mind' },
  { id: 'frost-golem', name: 'Frostgolem', weakness: 'vitality' },
  { id: 'chain-knight', name: 'Kettenritter', weakness: 'discipline' },
  { id: 'thunder-bull', name: 'Donnerstier', weakness: 'strength' },
  { id: 'dream-eater', name: 'Traumfresser', weakness: 'mind' },
  { id: 'thorn-queen', name: 'Dornenkönigin', weakness: 'vitality' },
  { id: 'clock-demon', name: 'Uhrendämon', weakness: 'discipline' },
];

export const DAILY_BOSSES: Boss[] = [
  { id: 'shadow-pup', name: 'Schattenwelpe', weakness: 'strength' },
  { id: 'mist-ghost', name: 'Nebelgeist', weakness: 'mind' },
  { id: 'frostling', name: 'Frostling', weakness: 'vitality' },
  { id: 'chain-squire', name: 'Kettenknappe', weakness: 'discipline' },
  { id: 'storm-beetle', name: 'Gewitterkäfer', weakness: 'strength' },
  { id: 'nightmare-moth', name: 'Albtraumfalter', weakness: 'mind' },
  { id: 'thorn-vine', name: 'Dornenranke', weakness: 'vitality' },
  { id: 'gear-goblin', name: 'Zahnradkobold', weakness: 'discipline' },
];

export const WEAKNESS_FACTOR = 2;
export const CRIT_FACTOR = 2;
const CRIT_CHANCE = 0.1;
/** Full sets, see `SETS` in loot.ts. */
const WOLF_CRIT_CHANCE = 0.2;
const DREAM_CRIT_FACTOR = 3;
const QUEEN_WEAKNESS_FACTOR = 3;
const KNIGHT_PERFECT_FACTOR = 3;
const BULL_TRAINING_FACTOR = 2;
const GOLEM_HP_FACTOR = 0.9;
const CLOCK_MAX_PERCENT = 15;
const FIRST_HP = 250;
const MIN_HP = 150;
const HP_FACTOR = 1.15;
const HISTORY_WEEKS = 3;
/** Places in the queue before an escaped boss: it is back three weeks later. */
const RETURN_AFTER = 2;
/** A daily boss falls on a day as good as usual; hitting its weakness makes up for a weaker one. */
const DAILY_FIRST_HP = 40;
const DAILY_MIN_HP = 30;
const DAILY_HP_FACTOR = 0.9;
const DAILY_HISTORY = 7;

export interface BossFight {
  boss: Boss;
  /** First and last day: a whole week, or the same day for a daily boss. */
  from: DateKey;
  to: DateKey;
  maxHp: number;
  hp: number;
  /** Damage minus healing without equipment, going on after the final hit; for comparing with friends. */
  dealt: number;
  /** What it drops, also while it is still standing. */
  drop?: Item;
  /** Critical hits so far, also after the final hit. */
  crits: number;
  /** Day of the final hit. */
  beatenOn?: DateKey;
}

/** Stored in user data for opened chests: never change. */
export const fightKey = (f: BossFight): string => `${f.from === f.to ? 'day' : 'week'}:${f.from}`;

export const mondayOf = (date: DateKey): DateKey => {
  const d = keyToDate(date);
  return dateKey(addDays(d, -weekdayIndex(d)));
};

/** Positive for damage, negative for healing. */
export const damageOf = (event: XpEvent, boss: Boss, weaknessFactor = WEAKNESS_FACTOR): number =>
  event.xp > 0 && event.area === boss.weakness ? event.xp * weaknessFactor : event.xp;

/**
 * About every tenth hit. Drawn per day and deed, so unchecking and checking again changes nothing.
 * Not part of `dealt`: luck must not decide the leaderboard.
 */
export const isCrit = (e: XpEvent, gear: OwnedItem[] = []): boolean =>
  e.xp > 0 && seeded(`${e.date} crit ${e.kind} ${e.id ?? e.label}`) < (fullSet(gear) === 'shadow-wolf' ? WOLF_CRIT_CHANCE : CRIT_CHANCE);

/** What really hits the boss: weakness, equipment, sets and critical hits. `streak` is its length that day. */
function hitOf(e: XpEvent, boss: Boss, gear: OwnedItem[], streak: number): number {
  const set = fullSet(gear);
  const base = damageOf(e, boss, set === 'thorn-queen' ? QUEEN_WEAKNESS_FACTOR : WEAKNESS_FACTOR);
  const damage = applyGear(base, e.area, gear, set === 'clock-demon' ? Math.min(CLOCK_MAX_PERCENT, streak) : 0);
  let factor = 1;
  if (set === 'chain-knight' && e.kind === 'perfect') factor = KNIGHT_PERFECT_FACTOR;
  if (set === 'thunder-bull' && e.kind === 'training') factor = BULL_TRAINING_FACTOR;
  if (isCrit(e, gear)) factor *= set === 'dream-eater' ? DREAM_CRIT_FACTOR : CRIT_FACTOR;
  return damage * factor;
}

export interface Battles {
  /** Oldest first; the last one is the current week or day. */
  weekly: BossFight[];
  daily: BossFight[];
  /** Everything won so far. */
  owned: OwnedItem[];
  /** Worn items that work today. */
  gear: OwnedItem[];
}

const nextDay = (date: DateKey) => dateKey(addDays(keyToDate(date), 1));
const average = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

/**
 * Plays all days since the start in order, because a drop helps from the next day on.
 * HP follow plain XP without gear, so better items do not make the next boss tougher.
 * `events` are newest first.
 */
export function computeBattles(events: XpEvent[], startDate: DateKey, today: DateKey, history: EquipEntry[] = []): Battles {
  const byDay = new Map<DateKey, XpEvent[]>();
  for (const e of [...events].reverse()) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);

  const queue = [...BOSSES];
  const weekly: BossFight[] = [];
  const daily: BossFight[] = [];
  const drops: Item[] = [];
  const earnedPerDay: number[] = [];
  const earnedPerWeek: number[] = [];
  let missed = 0;
  const streaks = computeStreak(events, startDate, today).byDay;
  const gearAt = (date: DateKey) => wornItems(gearOn(history, date), collect(drops));
  let gear = gearAt(startDate);
  // `maxHp` stays, because the leaderboard measures by it.
  const startHp = (maxHp: number) => (fullSet(gear) === 'frost-golem' ? Math.round(maxHp * GOLEM_HP_FACTOR) : maxHp);

  const startWeek = (from: DateKey, days: number) => {
    const boss = queue.shift()!;
    const past = earnedPerWeek.slice(-HISTORY_WEEKS);
    const usual = past.length ? Math.max(MIN_HP, average(past) * HP_FACTOR) : (FIRST_HP * days) / 7;
    const maxHp = Math.round(usual / 10) * 10;
    weekly.push({ boss, from, to: dateKey(addDays(keyToDate(from), 6)), maxHp, hp: startHp(maxHp), dealt: 0, crits: 0, drop: epicOf(boss.id) });
    missed = 0;
  };
  const endWeek = ({ boss, beatenOn }: BossFight, days: number) => {
    // A short first week counts as if it had gone on like that.
    earnedPerWeek.push((earnedPerDay.slice(-days).reduce((a, b) => a + b, 0) * 7) / days);
    if (beatenOn) queue.push(boss);
    else queue.splice(RETURN_AFTER, 0, boss);
  };
  const hit = (fight: BossFight, damage: number, date: DateKey) => {
    if (fight.beatenOn) return;
    fight.hp = Math.min(fight.maxHp, Math.max(0, fight.hp - damage));
    if (fight.hp > 0) return;
    fight.beatenOn = date;
    if (fight.drop) drops.push(fight.drop);
  };

  const firstDays = 7 - weekdayIndex(keyToDate(startDate));
  startWeek(mondayOf(startDate), firstDays);
  for (let date = startDate; date <= today; date = nextDay(date)) {
    gear = gearAt(date);
    const streak = streaks.get(date) ?? 0;
    if (date !== startDate && mondayOf(date) === date) {
      endWeek(weekly[weekly.length - 1], weekly.length === 1 ? firstDays : 7);
      startWeek(date, 7);
    }
    const week = weekly[weekly.length - 1];
    const past = earnedPerDay.slice(-DAILY_HISTORY);
    const maxHp = past.length ? Math.max(DAILY_MIN_HP, Math.round((average(past) * DAILY_HP_FACTOR) / 5) * 5) : DAILY_FIRST_HP;
    const enemy = DAILY_BOSSES[Math.floor(seeded(`${date} boss`) * DAILY_BOSSES.length)];
    const day: BossFight = { boss: enemy, from: date, to: date, maxHp, hp: startHp(maxHp), dealt: 0, crits: 0, drop: dailyDrop(date) };
    daily.push(day);

    // Missed habits are only known once the day is over, so they come after everything done that day.
    // Otherwise a boss beaten today could be alive again tomorrow.
    const ofDay = [...(byDay.get(date) ?? [])].sort((a, b) => Number(a.xp < 0) - Number(b.xp < 0));
    for (const e of ofDay) {
      week.dealt += damageOf(e, week.boss);
      if (e.xp > 0) day.dealt += damageOf(e, enemy);
      if (isCrit(e, gear)) {
        week.crits++;
        day.crits++;
      }
      if (e.xp > 0) hit(day, hitOf(e, enemy, gear, streak), date);
      if (e.xp < 0 && ++missed <= ignoredHeals(gear)) continue;
      hit(week, hitOf(e, week.boss, gear, streak), date);
    }
    earnedPerDay.push(ofDay.reduce((sum, e) => sum + Math.max(0, e.xp), 0));
  }
  return { weekly, daily, owned: collect(drops), gear };
}

/** Today's hits on the boss, strongest first; healing is negative. */
export function hitsOn(events: XpEvent[], boss: Boss, date: DateKey, gear: OwnedItem[] = [], streak = 0): { label: string; damage: number }[] {
  const sums = new Map<string, number>();
  for (const e of events) if (e.date === date) sums.set(e.label, (sums.get(e.label) ?? 0) + hitOf(e, boss, gear, streak));
  return [...sums].map(([label, damage]) => ({ label, damage })).sort((a, b) => b.damage - a.damage);
}

/** How often each boss was beaten. */
export function trophies(fights: BossFight[]): Map<string, number> {
  const count = new Map<string, number>();
  for (const f of fights) if (f.beatenOn) count.set(f.boss.id, (count.get(f.boss.id) ?? 0) + 1);
  return count;
}
