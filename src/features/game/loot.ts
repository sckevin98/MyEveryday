// Equipment dropped by the weekly boss: pure functions. Which items are owned follows from the beaten
// fights; only the choice of worn items is stored. Items change the boss fight, never XP.
import { addDays, type DateKey, dateKey, keyToDate } from '../habits/lib.ts';
import { type AreaId, AREAS } from './engine.ts';

export type Slot = 'weapon' | 'armor' | 'amulet';
export type Rarity = 'common' | 'rare' | 'epic';

export type Effect =
  /** Extra damage for one area. */
  | { kind: 'area'; area: AreaId; percent: number }
  /** Extra damage for everything. */
  | { kind: 'all'; percent: number }
  /** The first missed habits of a week do not heal the boss. */
  | { kind: 'shield'; count: number };

export interface Item {
  /** Stored in user data: never rename. */
  id: string;
  name: string;
  slot: Slot;
  rarity: Rarity;
  effect: Effect;
}

export const SLOTS: { id: Slot; label: string }[] = [
  { id: 'weapon', label: 'Waffe' },
  { id: 'armor', label: 'Rüstung' },
  { id: 'amulet', label: 'Amulett' },
];

export const RARITY_LABEL: Record<Rarity, string> = { common: 'Gewöhnlich', rare: 'Selten', epic: 'Episch' };

const boost = (area: AreaId, percent: number): Effect => ({ kind: 'area', area, percent });
const all = (percent: number): Effect => ({ kind: 'all', percent });
const shield = (count: number): Effect => ({ kind: 'shield', count });

/** Items themed after the weekly bosses. A weekly boss drops its epic one, daily bosses any of the others. */
export const LOOT: Record<string, Item[]> = {
  'shadow-wolf': [
    { id: 'wolf-dagger', name: 'Wolfszahndolch', slot: 'weapon', rarity: 'common', effect: boost('strength', 10) },
    { id: 'wolf-pelt', name: 'Schattenpelz', slot: 'armor', rarity: 'rare', effect: shield(2) },
    { id: 'wolf-eye', name: 'Auge des Rudels', slot: 'amulet', rarity: 'epic', effect: boost('strength', 25) },
  ],
  'mist-witch': [
    { id: 'witch-pearl', name: 'Nebelperle', slot: 'amulet', rarity: 'common', effect: boost('mind', 10) },
    { id: 'witch-staff', name: 'Hexenstab', slot: 'weapon', rarity: 'rare', effect: boost('mind', 15) },
    { id: 'witch-veil', name: 'Nebelschleier', slot: 'armor', rarity: 'epic', effect: shield(3) },
  ],
  'frost-golem': [
    { id: 'golem-plate', name: 'Frostpanzer', slot: 'armor', rarity: 'common', effect: shield(1) },
    { id: 'golem-heart', name: 'Herz aus Eis', slot: 'amulet', rarity: 'rare', effect: boost('vitality', 15) },
    { id: 'golem-hammer', name: 'Gletscherhammer', slot: 'weapon', rarity: 'epic', effect: boost('strength', 25) },
  ],
  'chain-knight': [
    { id: 'knight-mail', name: 'Kettenhemd', slot: 'armor', rarity: 'common', effect: boost('discipline', 10) },
    { id: 'knight-flail', name: 'Kettenmorgenstern', slot: 'weapon', rarity: 'rare', effect: boost('discipline', 15) },
    { id: 'knight-seal', name: 'Siegel der Treue', slot: 'amulet', rarity: 'epic', effect: boost('discipline', 25) },
  ],
  'thunder-bull': [
    { id: 'bull-spear', name: 'Hornspeer', slot: 'weapon', rarity: 'common', effect: all(5) },
    { id: 'bull-stone', name: 'Donnerstein', slot: 'amulet', rarity: 'rare', effect: boost('strength', 15) },
    { id: 'bull-harness', name: 'Sturmharnisch', slot: 'armor', rarity: 'epic', effect: all(12) },
  ],
  'dream-eater': [
    { id: 'dream-catcher', name: 'Traumfänger', slot: 'amulet', rarity: 'common', effect: boost('vitality', 10) },
    { id: 'dream-cloak', name: 'Mantel der Träume', slot: 'armor', rarity: 'rare', effect: boost('mind', 15) },
    { id: 'dream-blade', name: 'Klinge des Erwachens', slot: 'weapon', rarity: 'epic', effect: boost('mind', 25) },
  ],
  'thorn-queen': [
    { id: 'thorn-whip', name: 'Dornenpeitsche', slot: 'weapon', rarity: 'common', effect: boost('vitality', 10) },
    { id: 'thorn-armor', name: 'Rosenpanzer', slot: 'armor', rarity: 'rare', effect: boost('vitality', 15) },
    { id: 'thorn-blossom', name: 'Blüte der Königin', slot: 'amulet', rarity: 'epic', effect: boost('vitality', 25) },
  ],
  'clock-demon': [
    { id: 'clock-gear', name: 'Zahnradamulett', slot: 'amulet', rarity: 'common', effect: shield(1) },
    { id: 'clock-armor', name: 'Uhrwerkrüstung', slot: 'armor', rarity: 'rare', effect: all(8) },
    { id: 'clock-hand', name: 'Zeiger der Ewigkeit', slot: 'weapon', rarity: 'epic', effect: boost('discipline', 25) },
  ],
};

export interface LootSet {
  /** Id of the weekly boss it belongs to. */
  id: string;
  name: string;
  /** What all three items together do; the numbers are in `boss.ts`. */
  bonus: string;
}

/** One item per slot each, so a full set fills all three. */
export const SETS: LootSet[] = [
  { id: 'shadow-wolf', name: 'Schattenwolf', bonus: 'Kritische Treffer kommen doppelt so oft' },
  { id: 'mist-witch', name: 'Nebelhexe', bonus: 'Verpasste Habits heilen den Wochenboss nicht' },
  { id: 'frost-golem', name: 'Frostgolem', bonus: 'Neue Bosse starten mit 10 % weniger Leben' },
  { id: 'chain-knight', name: 'Kettenritter', bonus: 'Ein perfekter Tag trifft 3-fach' },
  { id: 'thunder-bull', name: 'Donnerstier', bonus: 'Trainings treffen doppelt' },
  { id: 'dream-eater', name: 'Traumfresser', bonus: 'Kritische Treffer machen 3-fachen Schaden' },
  { id: 'thorn-queen', name: 'Dornenkönigin', bonus: 'Die Schwäche eines Bosses zählt 3-fach' },
  { id: 'clock-demon', name: 'Uhrendämon', bonus: '+1 % Schaden pro Tag deiner Serie, höchstens 15 %' },
];

/** Two items of a set: a little more damage for everything. */
export const PAIR_PERCENT = 5;

const SET_OF = new Map(Object.entries(LOOT).flatMap(([id, items]) => items.map((i) => [i.id, id] as const)));
export const setOf = (item: Item): LootSet => SETS.find((s) => s.id === SET_OF.get(item.id))!;

/** The set most of the worn items belong to. With three slots only one can have two or more. */
export function wornSet(gear: Item[]): { set: LootSet; count: number } | undefined {
  const sets = gear.map(setOf);
  const counts = SETS.map((set) => ({ set, count: sets.filter((s) => s === set).length }));
  return counts.find((c) => c.count >= 2);
}

/** Id of the set that is worn completely. */
export const fullSet = (gear: Item[]): string | undefined => {
  const worn = wornSet(gear);
  return worn?.count === SLOTS.length ? worn.set.id : undefined;
};

export const ITEMS = Object.values(LOOT).flat();
const byRarity = (rarity: Rarity) => ITEMS.filter((i) => i.rarity === rarity);

/** What a weekly boss always drops. */
export const epicOf = (bossId: string): Item | undefined => LOOT[bossId]?.find((i) => i.rarity === 'epic');

const RARE_CHANCE = 0.25;

/**
 * 0 to 1, always the same for the same text. Fights are recomputed on every render, so a drop must
 * not change; to the player it is still random.
 */
export function seeded(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

/** What the daily boss of that day drops: mostly common, sometimes rare, never epic. */
export function dailyDrop(date: DateKey): Item {
  const pool = byRarity(seeded(`${date} rarity`) < RARE_CHANCE ? 'rare' : 'common');
  return pool[Math.floor(seeded(`${date} item`) * pool.length)];
}

export const MAX_LEVEL = 5;

export interface OwnedItem extends Item {
  /** Drops beyond the first one, up to MAX_LEVEL. Each gives +1 % damage for everything. */
  level: number;
}

/** Drops in any order to items; duplicates raise the level. */
export function collect(drops: Item[]): OwnedItem[] {
  const count = new Map<string, number>();
  for (const { id } of drops) count.set(id, (count.get(id) ?? 0) + 1);
  return ITEMS.filter((i) => count.has(i.id)).map((i) => ({ ...i, level: Math.min(MAX_LEVEL, count.get(i.id)! - 1) }));
}

/** Worn item id per slot. */
export type Equipped = Partial<Record<Slot, string>>;

/** The worn items that count: owned and in the right slot. */
export const wornItems = <T extends Item>(equipped: Equipped, owned: T[]): T[] =>
  owned.filter((i) => equipped[i.slot] === i.id);

/** Drops ids that are unknown, not owned or in the wrong slot. */
export const cleanEquipped = (equipped: Equipped, owned: Item[]): Equipped =>
  Object.fromEntries(wornItems(equipped, owned).map((i) => [i.slot, i.id]));

// ── effects ──────────────────────────────────────────────────────────────────
/** Bonuses add up. Healing (negative) is not changed. */
export function applyGear(baseDamage: number, area: AreaId, gear: OwnedItem[], extraPercent = 0): number {
  if (baseDamage <= 0) return baseDamage;
  let percent = 100 + extraPercent + (wornSet(gear) ? PAIR_PERCENT : 0);
  for (const { effect, level } of gear) {
    percent += level;
    if (effect.kind === 'all' || (effect.kind === 'area' && effect.area === area)) percent += effect.percent;
  }
  return Math.round((baseDamage * percent) / 100);
}

/** How many missed habits per week do not heal the boss. */
export const ignoredHeals = (gear: Item[]): number =>
  fullSet(gear) === 'mist-witch' ? Infinity : gear.reduce((sum, { effect }) => sum + (effect.kind === 'shield' ? effect.count : 0), 0);

export const itemName = (i: OwnedItem): string => (i.level ? `${i.name} +${i.level}` : i.name);

export const itemText = (i: OwnedItem): string => effectText(i.effect) + (i.level ? `, dazu +${i.level} % durch alles` : '');

export function effectText(effect: Effect): string {
  switch (effect.kind) {
    case 'area':
      return `+${effect.percent} % Schaden durch ${AREAS.find((a) => a.id === effect.area)?.label}`;
    case 'all':
      return `+${effect.percent} % Schaden durch alles`;
    case 'shield':
      return effect.count === 1
        ? 'Das erste verpasste Habit der Woche heilt den Boss nicht'
        : `Die ersten ${effect.count} verpassten Habits der Woche heilen den Boss nicht`;
  }
}

// ── equip history ────────────────────────────────────────────────────────────
// Fights are recomputed from raw data, so the gear of earlier days has to stay known:
// otherwise changing an item today would rewrite fights that are long over.
export interface EquipEntry {
  /** First day this choice counts. */
  date: DateKey;
  slots: Equipped;
}

/** Worn on that day. `history` is sorted by date, as `withEquipped` keeps it. */
export const gearOn = (history: EquipEntry[], date: DateKey): Equipped =>
  history.findLast((e) => e.date <= date)?.slots ?? {};

/** Puts an item on, or takes it off without an id. Replaces the entry of that day and any later one. */
export function withEquipped(history: EquipEntry[], date: DateKey, slot: Slot, itemId: string | undefined): EquipEntry[] {
  const { [slot]: _old, ...slots } = gearOn(history, date);
  return [...history.filter((e) => e.date < date), { date, slots: itemId ? { ...slots, [slot]: itemId } : slots }];
}

/**
 * From when a change made today counts: tomorrow if a boss was beaten today. Otherwise the change
 * would recompute the winning day and could bring the boss back, taking its drop away again.
 */
export const equipDate = (wins: (DateKey | undefined)[], today: DateKey): DateKey =>
  wins.includes(today) ? dateKey(addDays(keyToDate(today), 1)) : today;
