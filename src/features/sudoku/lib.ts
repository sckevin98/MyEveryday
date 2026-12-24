// Pure Sudoku logic: generator, solver and moves. A grid is 81 numbers, 0 is empty.
export const SUDOKU_KEY = 'sudoku.current';

export type SudokuLevel = 'easy' | 'medium' | 'hard' | 'expert';

/**
 * `givens`: how many numbers stay at least. The first two levels can be solved by looking for the
 * only possible number or place; the others need more than that.
 */
export const SUDOKU_LEVELS: { id: SudokuLevel; label: string; givens: number; isSimple: boolean }[] = [
  { id: 'easy', label: 'Leicht', givens: 42, isSimple: true },
  { id: 'medium', label: 'Mittel', givens: 33, isSimple: true },
  { id: 'hard', label: 'Schwer', givens: 29, isSimple: false },
  { id: 'expert', label: 'Experte', givens: 24, isSimple: false },
];

export interface SudokuGame {
  id: string;
  level: SudokuLevel;
  givens: number[];
  solution: number[];
  values: number[];
  /** Bit n is set when n is noted. */
  notes: number[];
  isDone: boolean;
}

const CELLS = Array.from({ length: 81 }, (_, i) => i);
const rowOf = (i: number) => Math.floor(i / 9);
const colOf = (i: number) => i % 9;
const boxOf = (i: number) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);

const UNITS = [rowOf, colOf, boxOf].flatMap((unit) => Array.from({ length: 9 }, (_, n) => CELLS.filter((i) => unit(i) === n)));
/** All cells that share a row, column or box with a cell. */
export const PEERS = CELLS.map((i) => CELLS.filter((j) => j !== i && (rowOf(i) === rowOf(j) || colOf(i) === colOf(j) || boxOf(i) === boxOf(j))));

const ALL = 0b1111111110;
const isSingleBit = (mask: number) => mask !== 0 && (mask & (mask - 1)) === 0;
const digitsOf = (mask: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => mask & (1 << d));

function candidates(grid: number[], i: number): number {
  let mask = ALL;
  for (const j of PEERS[i]) mask &= ~(1 << grid[j]);
  return mask;
}

function shuffle<T>(list: T[], random: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Finds up to `limit` solutions; two are enough to know a puzzle is ambiguous. */
export function solve(grid: number[], limit = 2, random?: () => number): number[][] {
  const found: number[][] = [];
  const g = [...grid];
  const step = () => {
    let best = -1;
    let bestDigits: number[] = [];
    for (const i of CELLS) {
      if (g[i]) continue;
      const digits = digitsOf(candidates(g, i));
      if (best < 0 || digits.length < bestDigits.length) [best, bestDigits] = [i, digits];
      if (digits.length < 2) break;
    }
    if (best < 0) {
      found.push([...g]);
      return;
    }
    for (const d of random ? shuffle(bestDigits, random) : bestDigits) {
      g[best] = d;
      step();
      if (found.length >= limit) return;
    }
    g[best] = 0;
  };
  step();
  return found;
}

/** Solvable by single candidates and single places alone, which also proves the solution is unique. */
export function isSimple(grid: number[]): boolean {
  const g = [...grid];
  for (let moved = true; moved; ) {
    moved = false;
    for (const i of CELLS) {
      if (g[i]) continue;
      const mask = candidates(g, i);
      if (isSingleBit(mask)) {
        g[i] = digitsOf(mask)[0];
        moved = true;
      }
    }
    for (const unit of UNITS) {
      for (let d = 1; d <= 9; d++) {
        if (unit.some((i) => g[i] === d)) continue;
        const places = unit.filter((i) => !g[i] && candidates(g, i) & (1 << d));
        if (places.length === 1) {
          g[places[0]] = d;
          moved = true;
        }
      }
    }
  }
  return g.every(Boolean);
}

export function createSudoku(level: SudokuLevel, id: string, random = Math.random): SudokuGame {
  const rule = SUDOKU_LEVELS.find((l) => l.id === level)!;
  let best: { givens: number[]; solution: number[]; left: number } | undefined;
  for (let attempt = 0; attempt < 25; attempt++) {
    const solution = solve(Array(81).fill(0), 1, random)[0];
    const givens = [...solution];
    let left = 81;
    for (const i of shuffle(CELLS, random)) {
      if (left <= rule.givens) break;
      givens[i] = 0;
      if (rule.isSimple ? isSimple(givens) : solve(givens).length === 1) left--;
      else givens[i] = solution[i];
    }
    const fits = rule.isSimple || !isSimple(givens);
    if (fits && (!best || left < best.left)) best = { givens, solution, left };
    // 24 is rarely reached exactly; one more or two are just as hard.
    if (best && best.left <= rule.givens + (level === 'expert' ? 2 : 0)) break;
    // Every grid can be thinned out to a puzzle, only its difficulty is luck.
    if (!best && attempt === 24) best = { givens, solution, left };
  }
  const { givens, solution } = best!;
  return { id, level, givens, solution, values: [...givens], notes: Array(81).fill(0), isDone: false };
}

/** Same number twice in a row, column or box. */
export const conflicts = (values: number[]) => new Set(CELLS.filter((i) => values[i] && PEERS[i].some((j) => values[j] === values[i])));

const finish = (g: SudokuGame): SudokuGame => ({ ...g, isDone: g.values.every((v, i) => v === g.solution[i]) });

/** Puts a number, or removes it when it is already there. Notes it rules out disappear. */
export function setValue(g: SudokuGame, i: number, value: number): SudokuGame {
  if (g.isDone || g.givens[i]) return g;
  const next = g.values[i] === value ? 0 : value;
  const values = g.values.with(i, next);
  const notes = g.notes.map((n, j) => (j === i ? 0 : next && PEERS[i].includes(j) ? n & ~(1 << next) : n));
  return finish({ ...g, values, notes });
}

export function toggleNote(g: SudokuGame, i: number, value: number): SudokuGame {
  if (g.isDone || g.values[i]) return g;
  return { ...g, notes: g.notes.with(i, g.notes[i] ^ (1 << value)) };
}

/** Where a hint helps: the chosen cell if it is empty or wrong, else the first such cell. */
export function hintCell(g: SudokuGame, selected?: number): number | undefined {
  const needs = (i: number) => g.values[i] !== g.solution[i];
  return selected !== undefined && needs(selected) ? selected : CELLS.find(needs);
}
