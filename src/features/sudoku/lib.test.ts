import { describe, expect, test } from 'vitest';
import { conflicts, createSudoku, hintCell, isSimple, setValue, solve, SUDOKU_LEVELS, toggleNote } from './lib.ts';

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

describe('generator', () => {
  test.each(SUDOKU_LEVELS)('$label has exactly one solution and the right difficulty', ({ id, givens, isSimple: simple }) => {
    for (let s = 1; s <= 4; s++) {
      const g = createSudoku(id, 'x', seeded(s));
      expect(solve(g.givens)).toEqual([g.solution]);
      expect(conflicts(g.solution).size).toBe(0);
      expect(isSimple(g.givens)).toBe(simple);
      const count = g.givens.filter(Boolean).length;
      expect(count).toBeGreaterThanOrEqual(givens);
      expect(count).toBeLessThanOrEqual(givens + 3);
    }
  });
});

describe('moves', () => {
  const game = createSudoku('easy', 'x', seeded(7));
  const empty = game.givens.findIndex((v) => !v);

  test('givens cannot be changed, a second tap removes a number', () => {
    const given = game.givens.findIndex(Boolean);
    expect(setValue(game, given, 1)).toBe(game);
    expect(setValue(setValue(game, empty, 5), empty, 5).values[empty]).toBe(0);
  });

  test('a number clears its notes in the same row, column and box', () => {
    const other = game.givens.findIndex((v, i) => !v && i > empty && (Math.floor(i / 9) === Math.floor(empty / 9) || i % 9 === empty % 9));
    const noted = toggleNote(toggleNote(game, other, 5), other, 6);
    expect(setValue(noted, empty, 5).notes[other]).toBe(1 << 6);
  });

  test('hints lead to the solution', () => {
    let g = game;
    for (let i = hintCell(g); i !== undefined; i = hintCell(g)) g = setValue(g, i, g.solution[i]);
    expect(g.isDone).toBe(true);
  });
});
