import { describe, expect, test } from 'vitest';
import { BOSSES } from './boss.ts';
import { applyGear, cleanEquipped, collect, dailyDrop, equipDate, type EquipEntry, gearOn, ignoredHeals, LOOT, MAX_LEVEL, SLOTS, withEquipped, wornItems } from './loot.ts';

const items = Object.values(LOOT).flat();
const pick = (...ids: string[]) => collect(items.filter((i) => ids.includes(i.id)));

describe('loot table', () => {
  test('every boss has one item per rarity and ids are unique', () => {
    expect(Object.keys(LOOT).sort()).toEqual(BOSSES.map((b) => b.id).sort());
    for (const drops of Object.values(LOOT)) expect(drops.map((i) => i.rarity)).toEqual(['common', 'rare', 'epic']);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
  });

  test('every slot has items of every rarity', () => {
    for (const { id } of SLOTS) expect(new Set(items.filter((i) => i.slot === id).map((i) => i.rarity)).size).toBe(3);
  });
});

describe('owned and worn items', () => {
  test('duplicates raise the level up to the maximum', () => {
    const [item] = items;
    expect(collect([item])).toEqual([{ ...item, level: 0 }]);
    expect(collect([item, item, item])[0].level).toBe(2);
    expect(collect(Array(20).fill(item))[0].level).toBe(MAX_LEVEL);
  });

  test('daily drops are stable, never epic, mostly common and reach every such item', () => {
    const dates = Array.from({ length: 1000 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
    const drops = dates.map(dailyDrop);
    expect(dates.map(dailyDrop)).toEqual(drops);
    const rare = drops.filter((d) => d.rarity === 'rare').length;
    expect(rare).toBeGreaterThan(180);
    expect(rare).toBeLessThan(320);
    expect(new Set(drops.map((d) => d.id)).size).toBe(16);
    expect(drops.some((d) => d.rarity === 'epic')).toBe(false);
  });

  test('unknown, not owned and misplaced ids do not count', () => {
    const owned = pick('wolf-dagger', 'wolf-pelt');
    expect(cleanEquipped({ weapon: 'wolf-dagger', armor: 'golem-plate', amulet: 'wolf-pelt' }, owned)).toEqual({ weapon: 'wolf-dagger' });
    expect(wornItems({ weapon: 'gone' }, owned)).toEqual([]);
  });
});

describe('effects', () => {
  test('bonuses add up, only for their area, and stay integers', () => {
    const gear = pick('wolf-dagger', 'bull-harness');
    expect(applyGear(50, 'strength', gear)).toBe(61);
    expect(applyGear(50, 'mind', gear)).toBe(56);
    expect(applyGear(5, 'strength', pick('wolf-dagger'))).toBe(6);
    expect(applyGear(7, 'mind', [])).toBe(7);
    expect(applyGear(100, 'mind', [{ ...pick('wolf-dagger')[0], level: 3 }])).toBe(103);
  });

  test('healing is not raised, shields add up', () => {
    expect(applyGear(-15, 'strength', pick('wolf-dagger'))).toBe(-15);
    expect(ignoredHeals(pick('wolf-pelt', 'clock-gear', 'wolf-dagger'))).toBe(3);
  });
});

describe('equip history', () => {
  test('a change leaves earlier days alone', () => {
    let h = withEquipped([], '2026-12-21', 'weapon', 'wolf-dagger');
    h = withEquipped(h, '2026-12-23', 'armor', 'wolf-pelt');
    expect(gearOn(h, '2026-12-20')).toEqual({});
    expect(gearOn(h, '2026-12-22')).toEqual({ weapon: 'wolf-dagger' });
    expect(gearOn(h, '2027-01-05')).toEqual({ weapon: 'wolf-dagger', armor: 'wolf-pelt' });
  });

  test('changes on the same day share one entry, also taking an item off', () => {
    let h = withEquipped([], '2026-12-21', 'weapon', 'wolf-dagger');
    h = withEquipped(h, '2026-12-21', 'armor', 'wolf-pelt');
    h = withEquipped(h, '2026-12-21', 'weapon', undefined);
    expect(h).toEqual([{ date: '2026-12-21', slots: { armor: 'wolf-pelt' } }]);
  });

  test('a new choice also replaces one planned for later', () => {
    const h: EquipEntry[] = [{ date: '2026-12-28', slots: { weapon: 'wolf-dagger' } }];
    expect(withEquipped(h, '2026-12-24', 'amulet', 'witch-pearl')).toEqual([{ date: '2026-12-24', slots: { amulet: 'witch-pearl' } }]);
  });

  test('after a win a change counts from tomorrow', () => {
    expect(equipDate([undefined, '2026-12-23'], '2026-12-24')).toBe('2026-12-24');
    expect(equipDate([undefined, '2026-12-24'], '2026-12-24')).toBe('2026-12-25');
  });
});
