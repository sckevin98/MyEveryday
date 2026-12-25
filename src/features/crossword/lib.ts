// Pure crossword logic: word list, generator and moves. Dense 5x5 grids after "The Mini":
// every letter belongs to an across and a down word.
import type { DateKey } from '../habits/lib.ts';

/** The older loose puzzles are still under `crossword.current`; they do not fit this format. */
export const CROSSWORD_KEY = 'crossword.mini';

export const GRID = 5;

/** `#` is a black square. All of them can be filled within a moment; a fully open grid cannot. */
export const PATTERNS = [
  ['#....', '.....', '.....', '.....', '....#'],
  ['#...#', '.....', '.....', '.....', '.....'],
  ['#...#', '.....', '.....', '.....', '....#'],
  ['#...#', '.....', '.....', '.....', '#...#'],
  ['##...', '.....', '.....', '.....', '...##'],
  ['##...', '#....', '.....', '....#', '...##'],
];

export interface Entry {
  answer: string;
  clue: string;
}

export interface PlacedWord extends Entry {
  number: number;
  isAcross: boolean;
  /** Cell indices, one per letter. */
  cells: number[];
}

export interface CrosswordGame {
  id: string;
  /** Set for the puzzle of the day. */
  day?: DateKey;
  words: PlacedWord[];
  /** Typed letters by cell index. */
  letters: Record<number, string>;
  isDone: boolean;
  /** Playing time so far. */
  seconds: number;
  /** Checked or uncovered something: the time does not count. */
  isHelped: boolean;
  /** Answers of the last puzzles, newest last; they are not asked again for a while. */
  recent: string[];
}

const REMEMBERED = 100;

/** Crosswords write Ä as AE and ß as SS. */
export const toAnswer = (word: string) =>
  word.toUpperCase().replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/ß/g, 'SS');

export function parseWords(text: string): Entry[] {
  return text.split(/\r?\n/).filter(Boolean).map((line) => {
    const [word, clue] = line.split(';');
    return { answer: toAnswer(word), clue };
  });
}

export const dailyId = (day: DateKey) => `crossword-${day}`;

// ── generator ────────────────────────────────────────────────────────────────
/** Same numbers for the same text (mulberry32), so everybody gets the same puzzle of the day. */
export function randomFrom(text: string): () => number {
  let a = 0;
  for (const ch of text) a = (Math.imul(a, 31) + ch.charCodeAt(0)) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function shuffle<T>(list: T[], random: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Runs of white cells: across first, each from top left to bottom right. */
function runsOf(isBlack: (cell: number) => boolean): { isAcross: boolean; cells: number[] }[] {
  const runs: { isAcross: boolean; cells: number[] }[] = [];
  for (const isAcross of [true, false]) {
    for (let line = 0; line < GRID; line++) {
      let cells: number[] = [];
      for (let i = 0; i <= GRID; i++) {
        const cell = isAcross ? line * GRID + i : i * GRID + line;
        if (i < GRID && !isBlack(cell)) cells.push(cell);
        else {
          if (cells.length) runs.push({ isAcross, cells });
          cells = [];
        }
      }
    }
  }
  return runs;
}

/** EDEL and EDLER may meet, TAG and TAGE or DATEN and DATEI may not: that looks like the same word twice. */
const isSimilar = (a: string, b: string) => a.slice(0, 4) === b.slice(0, 4) || a.startsWith(b) || b.startsWith(a);

/**
 * Fills the most restricted word first and steps back when a crossing has no word left. Counts steps
 * instead of time, because the puzzle of the day must come out the same on slow and fast phones.
 */
function fill(slots: number[][], entries: Entry[], random: () => number, maxSteps: number): Entry[] | undefined {
  const byLength = new Map<number, Entry[]>();
  for (const e of entries) byLength.set(e.answer.length, [...(byLength.get(e.answer.length) ?? []), e]);
  const letters: (string | undefined)[] = [];
  const placed: (Entry | undefined)[] = slots.map(() => undefined);
  let steps = 0;

  const fits = (slot: number[], pool: Entry[]) => {
    const fixed = slot.flatMap((c, i) => (letters[c] ? [[i, letters[c]] as const] : []));
    return pool.filter(({ answer }) => fixed.every(([i, l]) => answer[i] === l));
  };
  /** `pools` only ever shrink on the way down, which keeps each step cheap. */
  const next = (pools: Entry[][]): boolean => {
    if (++steps > maxSteps) return false;
    let slot = -1;
    pools.forEach((p, i) => {
      if (!placed[i] && (slot < 0 || p.length < pools[slot].length)) slot = i;
    });
    if (slot < 0) return true;
    for (const entry of shuffle(pools[slot], random)) {
      const fresh = slots[slot].filter((c) => !letters[c]);
      slots[slot].forEach((c, i) => (letters[c] = entry.answer[i]));
      placed[slot] = entry;
      const rest = pools.map((p, i) =>
        placed[i] ? p : (slots[i].some((c) => fresh.includes(c)) ? fits(slots[i], p) : p).filter((e) => !isSimilar(e.answer, entry.answer)));
      if (rest.every((p, i) => placed[i] || p.length) && next(rest)) return true;
      placed[slot] = undefined;
      for (const c of fresh) letters[c] = undefined;
      if (steps > maxSteps) return false;
    }
    return false;
  };
  return next(slots.map((s) => byLength.get(s.length) ?? [])) ? (placed as Entry[]) : undefined;
}

const MAX_STEPS = 1500;

export function createCrossword(entries: Entry[], id: string, { day, last, random = Math.random }: {
  day?: DateKey;
  last?: CrosswordGame | null;
  random?: () => number;
} = {}): CrosswordGame {
  const recent = [...(last?.recent ?? []), ...(last?.words.map((w) => w.answer) ?? [])].slice(-REMEMBERED);
  // The puzzle of the day must not depend on what this player solved before.
  const avoid = new Set(day ? [] : recent);
  const usable = entries.filter((e) => e.answer.length <= GRID && !avoid.has(e.answer));
  for (;;) {
    const pattern = PATTERNS[Math.floor(random() * PATTERNS.length)];
    const [flipX, flipY] = [random() < 0.5, random() < 0.5];
    const runs = runsOf((c) => {
      const [x, y] = [c % GRID, Math.floor(c / GRID)];
      return pattern[flipY ? GRID - 1 - y : y][flipX ? GRID - 1 - x : x] === '#';
    });
    const filled = fill(runs.map((r) => r.cells), usable, random, MAX_STEPS);
    if (!filled) continue;
    const starts = [...new Set(runs.map((r) => r.cells[0]))].sort((a, b) => a - b);
    const words = runs.map((r, i) => ({ ...filled[i], ...r, number: starts.indexOf(r.cells[0]) + 1 }))
      .sort((a, b) => Number(b.isAcross) - Number(a.isAcross) || a.number - b.number);
    return { id, ...(day && { day }), words, letters: {}, isDone: false, seconds: 0, isHelped: false, recent };
  }
}

export const createDaily = (entries: Entry[], day: DateKey, last?: CrosswordGame | null) =>
  createCrossword(entries, dailyId(day), { day, last, random: randomFrom(dailyId(day)) });

// ── playing ──────────────────────────────────────────────────────────────────
/** Right letter of every white cell. */
export function solutionOf(game: Pick<CrosswordGame, 'words'>): Map<number, string> {
  return new Map(game.words.flatMap((w) => w.cells.map((c, i) => [c, w.answer[i]] as const)));
}

export function setLetter(game: CrosswordGame, cell: number, letter: string): CrosswordGame {
  if (game.isDone) return game;
  const letters = { ...game.letters };
  if (letter) letters[cell] = letter;
  else delete letters[cell];
  return { ...game, letters, isDone: [...solutionOf(game)].every(([c, l]) => letters[c] === l) };
}

/** Word through a cell in the given direction; there always is one. */
export const wordAt = (game: CrosswordGame, cell: number, isAcross: boolean): PlacedWord =>
  game.words.find((w) => w.isAcross === isAcross && w.cells.includes(cell))!;

/**
 * Where the cursor goes after a letter was typed: to the next empty cell of the word, and from a full
 * word on to the next one with a gap. `game` is the state before that letter.
 */
export function afterTyping(game: CrosswordGame, cell: number, isAcross: boolean): { cell: number; isAcross: boolean } {
  const word = wordAt(game, cell, isAcross);
  const rest = word.cells.slice(word.cells.indexOf(cell) + 1);
  // Correcting a letter moves on by one cell only.
  if (game.letters[cell]) return { cell: rest[0] ?? cell, isAcross };
  const isEmpty = (c: number) => c !== cell && !game.letters[c];
  const at = game.words.indexOf(word);
  const order = [...game.words.slice(at + 1), ...game.words.slice(0, at)];
  const gap = rest.find(isEmpty) ?? word.cells.find(isEmpty);
  if (gap !== undefined) return { cell: gap, isAcross };
  const next = order.find((w) => w.cells.some(isEmpty));
  return next ? { cell: next.cells.find(isEmpty)!, isAcross: next.isAcross } : { cell: rest[0] ?? cell, isAcross };
}

export const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
