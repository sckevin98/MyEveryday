import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { afterTyping, createCrossword, createDaily, formatTime, GRID, parseWords, randomFrom, setLetter, solutionOf, toAnswer } from './lib.ts';

const entries = parseWords(readFileSync(new URL('./words.txt', import.meta.url), 'utf8'));
const listed = new Set(entries.map((e) => e.answer));

test('word list: unique, 3 to 5 letters, a clue that does not contain its answer', () => {
  expect(listed.size).toBe(entries.length);
  for (const { answer, clue } of entries) {
    expect(answer).toMatch(/^[A-Z]{3,5}$/);
    expect(clue.length).toBeGreaterThan(2);
    expect(` ${toAnswer(clue)} `).not.toContain(answer.length > 3 ? answer : ` ${answer} `);
  }
});

describe('puzzles', () => {
  const games = Array.from({ length: 40 }, (_, i) => createCrossword(entries, 'x', { random: randomFrom(`test ${i}`) }));

  test('every letter belongs to a listed word in both directions', () => {
    for (const g of games) {
      const sol = solutionOf(g);
      expect(sol.size).toBeGreaterThanOrEqual(19);
      for (const w of g.words) {
        expect(listed.has(w.answer)).toBe(true);
        expect(w.cells.map((c) => sol.get(c)).join('')).toBe(w.answer);
      }
      for (const cell of sol.keys()) expect(g.words.filter((w) => w.cells.includes(cell)).map((w) => w.isAcross)).toEqual([true, false]);
    }
  });

  test('words end at the edge or a black square, and none appears twice', () => {
    for (const g of games) {
      const sol = solutionOf(g);
      for (const { cells, isAcross } of g.words) {
        const line = isAcross ? Math.floor(cells[0] / GRID) : cells[0] % GRID;
        const all = Array.from({ length: GRID }, (_, i) => (isAcross ? line * GRID + i : i * GRID + line));
        expect(all.filter((c) => sol.has(c))).toEqual(cells);
      }
      expect(new Set(g.words.map((w) => w.answer)).size).toBe(g.words.length);
    }
  });

  test('clues are listed by number, across first', () => {
    for (const { words } of games) {
      const order = words.map((w) => w.number + (w.isAcross ? 0 : 100));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
  });

  test('the puzzle of the day is the same for everybody and new every day', () => {
    const one = createDaily(entries, '2026-12-25');
    expect(createDaily(entries, '2026-12-25', games[0]).words).toEqual(one.words);
    expect(createDaily(entries, '2026-12-26').words).not.toEqual(one.words);
  });

  test('further puzzles avoid the words of the last ones', () => {
    let last = games[0];
    const seen = new Set(last.words.map((w) => w.answer));
    for (let i = 0; i < 5; i++) {
      last = createCrossword(entries, 'x', { last, random: randomFrom(`next ${i}`) });
      for (const w of last.words) expect(seen.has(w.answer)).toBe(false);
      last.words.forEach((w) => seen.add(w.answer));
    }
  });

  test('is done only with every letter right', () => {
    let g = games[0];
    for (const [cell, letter] of solutionOf(g)) {
      expect(g.isDone).toBe(false);
      g = setLetter(g, cell, letter);
    }
    expect(g.isDone).toBe(true);
    expect(setLetter(g, g.words[0].cells[0], '')).toBe(g);
  });
});

test('typing walks through the word and on to the next one with a gap', () => {
  let g = createCrossword(entries, 'x', { random: randomFrom('cursor') });
  const [first, second] = g.words;
  let at = { cell: first.cells[0], isAcross: true };
  for (const cell of first.cells) {
    expect(at).toEqual({ cell, isAcross: true });
    at = afterTyping(g, cell, true);
    g = setLetter(g, cell, 'X');
  }
  expect(at).toEqual({ cell: second.cells[0], isAcross: true });
  // Correcting stays in the word.
  expect(afterTyping(g, first.cells[0], true).cell).toBe(first.cells[1]);
});

test('time', () => {
  expect([5, 65, 600].map(formatTime)).toEqual(['0:05', '1:05', '10:00']);
});
