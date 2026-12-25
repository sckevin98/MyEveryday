import { describe, expect, test } from 'vitest';
import { type Boss, BOSSES, computeBattles, hitsOn, isCrit } from './boss.ts';
import type { AreaId, EventKind, XpEvent } from './engine.ts';
import { applyGear, fullSet, ignoredHeals, LOOT, type OwnedItem, SETS, SLOTS, wornSet } from './loot.ts';

const day = '2026-12-21';
const wear = (id: string, count = 3): OwnedItem[] => LOOT[id].slice(0, count).map((i) => ({ ...i, level: 0 }));
/** Only the bonus of the set itself: the same items without their own effects. */
const plain = (id: string): OwnedItem[] => wear(id).map((i) => ({ ...i, effect: { kind: 'shield', count: 0 } }));
const ev = (kind: EventKind, area: AreaId, id: string): XpEvent => ({ date: day, xp: 100, area, kind, label: 'x', id });
const pick = (kind: EventKind, area: AreaId, isWanted: (e: XpEvent) => boolean) =>
  Array.from({ length: 500 }, (_, i) => ev(kind, area, `s${i}`)).find(isWanted)!;
const boss: Boss = BOSSES[0]; // weak to strength
const damage = (e: XpEvent, set: string, streak = 0) => hitsOn([e], boss, day, plain(set), streak)[0].damage;
const isNever = (e: XpEvent) => !isCrit(e, wear('shadow-wolf'));

describe('sets', () => {
  test('each weekly boss has one with an item per slot', () => {
    expect(SETS.map((s) => s.id).sort()).toEqual(BOSSES.map((b) => b.id).sort());
    for (const { id, name } of SETS) {
      expect(LOOT[id].map((i) => i.slot).sort()).toEqual(SLOTS.map((s) => s.id).sort());
      expect(BOSSES.find((b) => b.id === id)?.name).toBe(name);
    }
  });

  test('two items add damage, only three make it full', () => {
    expect(wornSet(wear('frost-golem', 1))).toBeUndefined();
    expect(wornSet(wear('frost-golem', 2))).toMatchObject({ count: 2, set: { name: 'Frostgolem' } });
    expect(fullSet(wear('frost-golem', 2))).toBeUndefined();
    expect(fullSet(wear('frost-golem'))).toBe('frost-golem');
    expect(applyGear(100, 'mind', plain('frost-golem').slice(0, 2))).toBe(105);
  });

  test('what each full set does', () => {
    const habit = pick('habit', 'mind', isNever);
    const crit = pick('habit', 'mind', (e) => isCrit(e));
    expect(damage(habit, 'frost-golem')).toBe(105);
    expect(damage(pick('perfect', 'discipline', isNever), 'chain-knight')).toBe(315);
    expect(damage(pick('training', 'vitality', isNever), 'thunder-bull')).toBe(210);
    expect(damage(crit, 'frost-golem')).toBe(210);
    expect(damage(crit, 'dream-eater')).toBe(315);
    expect(damage(pick('habit', 'strength', isNever), 'thorn-queen')).toBe(315);
    expect(damage(habit, 'clock-demon', 7)).toBe(112);
    expect(damage(habit, 'clock-demon', 99)).toBe(120);
    expect(ignoredHeals(wear('mist-witch'))).toBe(Infinity);
    const all = Array.from({ length: 1000 }, (_, i) => ev('habit', 'mind', `c${i}`));
    const share = (gear: OwnedItem[]) => all.filter((e) => isCrit(e, gear)).length / 1000;
    expect(share(wear('shadow-wolf'))).toBeGreaterThan(share([]) * 1.6);
  });

  test('a boss starts weaker against the golem set, but is measured by its full HP', () => {
    // Enough damage to win every fight, so that all items turn up after a while.
    const days = Array.from({ length: 200 }, (_, i) => {
      const d = new Date(2026, 11, 21 + i);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    const events = days.map((date, i): XpEvent => ({ ...ev('habit', 'mind', 'x'), date, xp: 100 + i * 20 })).reverse();
    const slots = Object.fromEntries(LOOT['frost-golem'].map((i) => [i.slot, i.id]));
    const { daily, weekly, gear } = computeBattles(events, days[0], days[199], [{ date: days[0], slots }]);
    expect(fullSet(gear)).toBe('frost-golem');
    const next = computeBattles(events.slice(1), days[0], days[199], [{ date: days[0], slots }]);
    expect(next.daily.at(-1)).toMatchObject({ hp: Math.round(daily.at(-1)!.maxHp * 0.9), maxHp: daily.at(-1)!.maxHp });
    expect(weekly.at(-1)!.dealt).toBeGreaterThan(0);
  });
});
