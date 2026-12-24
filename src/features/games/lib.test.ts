import { expect, test } from 'vitest';
import { gameDays } from './lib.ts';

test('gameDays counts puzzles and long games per day', () => {
  const chess = { id: 'a', date: '2026-12-24', mateIn: 1, isClean: true };
  const game = { id: 'b', date: '2026-12-24', game: 'sudoku' as const, level: 'easy' };
  expect(gameDays([chess], [game, { ...game, id: 'c', date: '2026-12-25' }])).toEqual([
    { date: '2026-12-24', quick: 1, long: 1 },
    { date: '2026-12-25', quick: 0, long: 1 },
  ]);
});
