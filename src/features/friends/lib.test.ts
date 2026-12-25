import { expect, test } from 'vitest';
import { type FriendMember, scoreOf, standings, winners } from './lib.ts';

const member = (nick: string, score?: number): FriendMember => ({
  id: nick, nick, rank: 'E', level: 1, isMe: false, weeks: score === undefined ? [] : [{ week: '2026-12-21', score, beaten: score >= 100 }],
});

test('score is the damage in percent, from 0 to the maximum', () => {
  expect(scoreOf({ dealt: 124, maxHp: 100 })).toBe(124);
  expect(scoreOf({ dealt: -30, maxHp: 100 })).toBe(0);
  expect(scoreOf({ dealt: 99_999, maxHp: 100 })).toBe(999);
});

test('the best comes first, ties share a place, missing weeks count as 0', () => {
  const list = standings([member('Cleo'), member('Ben', 80), member('Anna', 80), member('Dora', 120)], '2026-12-21');
  expect(list.map((s) => [s.place, s.member.nick, s.score])).toEqual([[1, 'Dora', 120], [2, 'Anna', 80], [2, 'Ben', 80], [4, 'Cleo', 0]]);
});

test('a week without any score has no winner', () => {
  expect(winners([member('Anna', 50), member('Ben', 50)], '2026-12-21')).toEqual(['Anna', 'Ben']);
  expect(winners([member('Anna', 50)], '2026-12-14')).toEqual([]);
});
