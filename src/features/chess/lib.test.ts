import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { chessDays, MATES, movesLeft, ofLevel, parsePuzzles, pickPuzzle } from './lib.ts';
import { isRightMove, play, readPosition, targets } from './rules.ts';

const load = (n: number) => parsePuzzles(readFileSync(new URL(`../../assets/chess/mate${n}.txt`, import.meta.url), 'utf8'), n);

describe('bundled puzzles', () => {
  test.each(MATES)('mate in %i: sorted, unique, and a sample ends in mate after exactly that many moves', (n) => {
    const all = load(n);
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    expect(all.every((p, i) => p.moves.length === 2 * n && (!i || all[i - 1].rating <= p.rating))).toBe(true);
    for (let i = 0; i < all.length; i += Math.ceil(all.length / 40)) {
      expect(readPosition(all[i].moves.reduce(play, all[i].fen)).isMate).toBe(true);
    }
  });
});

test('levels split the list into thirds without losing one', () => {
  const all = load(5);
  const parts = (['easy', 'medium', 'hard'] as const).map((l) => ofLevel(all, l));
  expect(parts.flat()).toEqual(all);
  expect(ofLevel(all, 'all')).toBe(all);
});

test('pickPuzzle prefers unsolved ones and never repeats the current one', () => {
  const [a, b, c] = load(1);
  expect(pickPuzzle([a, b, c], new Set([b.id]), a.id)).toBe(c);
  expect(pickPuzzle([a, b], new Set([a.id, b.id]), a.id)).toBe(b);
});

test('movesLeft counts own moves', () => {
  const p = load(3)[0];
  expect([0, 1, 2, 3, 4, 5, 6].map((ply) => movesLeft(p, ply))).toEqual([3, 3, 2, 2, 1, 1, 0]);
});

test('another mate counts, another move does not', () => {
  // Both rooks mate on the back rank; the puzzle lists only one.
  const puzzle = { id: 'x', fen: '', moves: ['', 'a1a8'], rating: 0, mateIn: 1 };
  const fen = '6k1/5ppp/8/8/8/8/8/RR4K1 w - - 0 1';
  expect(isRightMove(puzzle, 1, fen, 'a1a8')).toBe(true);
  expect(isRightMove(puzzle, 1, fen, 'b1b8')).toBe(true);
  expect(isRightMove(puzzle, 1, fen, 'a1a7')).toBe(false);
});

test('targets marks promotions', () => {
  expect(targets('8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a7').get('a8')).toBe(true);
});

test('chessDays counts per day', () => {
  const s = { mateIn: 1, isClean: true };
  expect(chessDays([{ ...s, id: 'a', date: '2026-12-24' }, { ...s, id: 'b', date: '2026-12-24' }])).toEqual([{ date: '2026-12-24', solved: 2 }]);
});
