import { describe, expect, test } from 'vitest';
import { BOSSES, computeBattles, DAILY_BOSSES, fightKey, hitsOn, isCrit, trophies } from './boss.ts';
import type { AreaId, XpEvent } from './engine.ts';
import { dailyDrop, epicOf } from './loot.ts';

const ev = (date: string, xp: number, area: AreaId = 'vitality'): XpEvent => ({ date, xp, area, kind: xp > 0 ? 'habit' : 'missed', label: 'x' });
/** The engine lists events newest first. */
const run = (events: XpEvent[], start: string, today: string) => computeBattles([...events].reverse(), start, today).weekly;

// 2026-12-21 is a Monday.
describe('weekly boss', () => {
  test('neighbours differ in weakness, also when the list starts over', () => {
    BOSSES.forEach((b, i) => expect(b.weakness).not.toBe(BOSSES[(i + 1) % BOSSES.length].weakness));
  });

  test('a start midweek gives a smaller boss', () => {
    expect(run([], '2026-12-21', '2026-12-21')[0].maxHp).toBe(250);
    const [f] = run([], '2026-12-24', '2026-12-25');
    expect(f).toMatchObject({ from: '2026-12-21', to: '2026-12-27', maxHp: 140, hp: 140 });
  });

  test('the weakness doubles damage, a missed habit heals up to full HP', () => {
    const day = '2026-12-21';
    expect(run([ev(day, 30)], day, day)[0].hp).toBe(220);
    expect(run([ev(day, 30, 'strength')], day, day)[0].hp).toBe(190);
    expect(run([ev(day, 30), ev('2026-12-22', -15)], day, '2026-12-23')[0].hp).toBe(235);
    expect(run([ev(day, -15)], day, '2026-12-22')[0].hp).toBe(250);
  });

  test('a beaten boss stays beaten', () => {
    const [f] = run([ev('2026-12-21', 250), ev('2026-12-22', -15)], '2026-12-21', '2026-12-23');
    expect(f).toMatchObject({ hp: 0, beatenOn: '2026-12-21', dealt: 235 });
  });

  test('a miss charged later does not undo the final hit of the same day', () => {
    const day = '2026-12-21';
    expect(run([ev(day, 100), ev(day, -15), ev(day, 150)], day, '2026-12-22')[0].beatenOn).toBe(day);
  });

  test('HP follow the last weeks but never drop below the minimum', () => {
    const fights = run([ev('2026-12-21', 400)], '2026-12-21', '2027-01-25');
    expect(fights.map((f) => f.maxHp)).toEqual([250, 460, 230, 150, 150, 150]);
  });

  test('an escaped boss returns after three weeks, a beaten one waits for the others', () => {
    const escaped = run([], '2026-12-21', '2027-01-11').map((f) => f.boss.id);
    expect(escaped[3]).toBe(escaped[0]);
    const weeks = Array.from({ length: 9 }, (_, i) => new Date(2026, 11, 21 + i * 7));
    const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const won = run(weeks.map((d, i) => ev(key(d), 400 * 2 ** i)), '2026-12-21', key(weeks[8]));
    expect(won.every((f) => f.beatenOn)).toBe(true);
    expect(won.map((f) => f.boss.id)).toEqual([...BOSSES, BOSSES[0]].map((b) => b.id));
    expect(trophies(won).get(BOSSES[0].id)).toBe(2);
  });

  test('hits of a day are summed per label', () => {
    const day = '2026-12-21';
    expect(hitsOn([ev(day, 10, 'strength'), ev(day, 5), ev('2026-12-20', 99)], BOSSES[0], day)).toEqual([{ label: 'x', damage: 25 }]);
  });
});

describe('daily boss', () => {
  const start = '2026-12-21';
  const play = (events: XpEvent[], today: string, history = [] as Parameters<typeof computeBattles>[3]) => computeBattles([...events].reverse(), start, today, history);

  test('there is one per day and it only fights that day', () => {
    const { daily } = play([ev(start, 20)], '2026-12-23');
    expect(daily.map((f) => f.from)).toEqual(['2026-12-21', '2026-12-22', '2026-12-23']);
    expect(daily[0].hp).toBeLessThan(daily[0].maxHp);
    expect(daily[1].hp).toBe(daily[1].maxHp);
    expect(DAILY_BOSSES).toContain(daily[0].boss);
  });

  test('HP follow the usual day', () => {
    const { daily } = play([ev(start, 100), ev('2026-12-22', 100)], '2026-12-24');
    expect(daily.map((f) => f.maxHp)).toEqual([40, 90, 90, 60]);
  });

  test('missed habits do not touch it', () => {
    const { daily } = play([ev(start, 10), ev(start, -15)], '2026-12-22');
    expect(daily[0].hp).toBeLessThanOrEqual(30);
  });

  test('its drop is won at once and works from the next day on', () => {
    const item = dailyDrop(start);
    const worn = [{ date: start, slots: { [item.slot]: item.id } }];
    const first = play([ev(start, 100)], start, worn);
    expect(first.owned.map((i) => i.id)).toEqual([item.id]);
    expect(first.gear).toEqual([]);
    expect(play([ev(start, 100)], '2026-12-22', worn).gear.map((i) => i.id)).toEqual([item.id]);
  });

  test('a weekly boss drops its epic item', () => {
    expect(play([ev(start, 250)], start).owned).toContainEqual({ ...epicOf(BOSSES[0].id)!, level: 0 });
  });
});

describe('critical hits', () => {
  const day = '2026-12-21';
  const all = Array.from({ length: 1000 }, (_, i): XpEvent => ({ ...ev(day, 10), id: `h${i}` }));
  const crit = all.find((e) => isCrit(e))!;
  const normal = all.find((e) => !isCrit(e))!;

  test('about every tenth, never for a missed habit', () => {
    const count = all.filter((e) => isCrit(e)).length;
    expect(count).toBeGreaterThan(70);
    expect(count).toBeLessThan(130);
    expect(all.some((e) => isCrit({ ...e, xp: -15 }))).toBe(false);
  });

  test('a new name does not draw again', () => {
    expect(isCrit({ ...crit, label: 'renamed' })).toBe(true);
  });

  test('deal double damage but leave the comparison with friends alone', () => {
    expect(run([normal], day, day)[0]).toMatchObject({ hp: 240, dealt: 10, crits: 0 });
    expect(run([crit], day, day)[0]).toMatchObject({ hp: 230, dealt: 10, crits: 1 });
    expect(hitsOn([crit], BOSSES[0], day)).toEqual([{ label: 'x', damage: 20 }]);
  });

  test('daily and weekly fights starting the same day have different keys', () => {
    const { weekly, daily } = computeBattles([], day, day);
    expect([fightKey(weekly[0]), fightKey(daily[0])]).toEqual([`week:${day}`, `day:${day}`]);
  });
});
