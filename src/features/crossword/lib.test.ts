import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { createCrossword, CROSSWORD_SIZES, parseWords, setLetter, solutionOf, toAnswer } from './lib.ts';

const entries = ['./words.txt', './kwdb.txt'].flatMap((f) => parseWords(readFileSync(new URL(f, import.meta.url), 'utf8')));

test('word list: unique, only A to Z, a clue that does not contain its answer', () => {
  expect(new Set(entries.map((e) => e.answer)).size).toBe(entries.length);
  for (const { answer, clue } of entries) {
    expect(answer).toMatch(/^[A-Z]{3,}$/);
    expect(clue.length).toBeGreaterThan(3);
    expect(toAnswer(clue)).not.toContain(answer.length > 3 ? answer : ` ${answer} `);
  }
});

describe.each(CROSSWORD_SIZES)('$label', ({ id, words, grid }) => {
  const games = Array.from({ length: 15 }, () => createCrossword(entries, id, 'x'));

  test('has enough words and fits the grid', () => {
    for (const g of games) {
      expect(g.words.length).toBeGreaterThanOrEqual(words - 1);
      expect(Math.max(g.width, g.height)).toBeLessThanOrEqual(grid);
    }
  });

  test('every run of letters is a listed word and crossings agree', () => {
    for (const g of games) {
      const sol = solutionOf(g);
      for (const w of g.words) expect(w.cells.map((c) => sol.get(c)).join('')).toBe(w.answer);
      const runs: string[] = [];
      const scan = (outer: number, inner: number, cell: (o: number, i: number) => number) => {
        for (let o = 0; o < outer; o++) {
          const line = Array.from({ length: inner }, (_, i) => sol.get(cell(o, i)) ?? ' ').join('');
          runs.push(...line.split(' ').filter((r) => r.length > 1));
        }
      };
      scan(g.height, g.width, (y, x) => y * g.width + x);
      scan(g.width, g.height, (x, y) => y * g.width + x);
      expect(runs.sort()).toEqual(g.words.map((w) => w.answer).sort());
    }
  });
});

test('is done only with every letter right, and avoids words of earlier puzzles', () => {
  const start = createCrossword(entries, 'small', 'x');
  let g = start;
  for (const [cell, letter] of solutionOf(start)) {
    expect(g.isDone).toBe(false);
    g = setLetter(g, cell, letter);
  }
  expect(g.isDone).toBe(true);
  const second = createCrossword(entries, 'small', 'y', start);
  const third = createCrossword(entries, 'small', 'z', second);
  const answers = [start, second, third].flatMap((p) => p.words.map((w) => w.answer));
  expect(new Set(answers).size).toBe(answers.length);
});
