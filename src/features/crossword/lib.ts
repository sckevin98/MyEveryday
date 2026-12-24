// Pure crossword logic: word list, generator and moves.
export const CROSSWORD_KEY = 'crossword.current';

export type CrosswordSize = 'small' | 'medium' | 'large';

export const CROSSWORD_SIZES: { id: CrosswordSize; label: string; words: number; grid: number }[] = [
  { id: 'small', label: 'Klein', words: 8, grid: 9 },
  { id: 'medium', label: 'Mittel', words: 13, grid: 11 },
  { id: 'large', label: 'Groß', words: 19, grid: 13 },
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
  size: CrosswordSize;
  width: number;
  height: number;
  words: PlacedWord[];
  /** Typed letters by cell index. */
  letters: Record<number, string>;
  isDone: boolean;
  /** Answers of earlier puzzles, newest last; they are not asked again for a while. */
  recent?: string[];
}

const REMEMBERED = 300;

/** Short words make the crossings, long ones are the harder questions; a layout needs both. */
const LONG = 8;

/** Crosswords write Ä as AE and ß as SS. */
export const toAnswer = (word: string) =>
  word.toUpperCase().replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/ß/g, 'SS');

export function parseWords(text: string): Entry[] {
  return text.split(/\r?\n/).filter(Boolean).map((line) => {
    const [word, clue] = line.split(';');
    return { answer: toAnswer(word), clue };
  });
}

function shuffle<T>(list: T[], random: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface Spot {
  entry: Entry;
  x: number;
  y: number;
  isAcross: boolean;
}

/** One layout: every word crosses an earlier one, and unrelated letters never touch. */
function layOut(pool: Entry[], target: number, n: number): { spots: Spot[]; crossings: number } {
  const grid = new Map<number, string>();
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= n || y >= n ? undefined : grid.get(y * n + x));
  // Cells taken per direction: ROSTOCK must not grow over a ROST that is already there.
  const taken = { across: new Set<number>(), down: new Set<number>() };
  const spots: Spot[] = [];
  let crossings = 0;

  const crossingsAt = ({ entry: { answer }, x, y, isAcross }: Spot): number => {
    const [dx, dy] = isAcross ? [1, 0] : [0, 1];
    if (x < 0 || y < 0 || x + dx * (answer.length - 1) >= n || y + dy * (answer.length - 1) >= n) return 0;
    if (at(x - dx, y - dy) || at(x + dx * answer.length, y + dy * answer.length)) return 0;
    let count = 0;
    for (let i = 0; i < answer.length; i++) {
      const [cx, cy] = [x + dx * i, y + dy * i];
      if (taken[isAcross ? 'across' : 'down'].has(cy * n + cx)) return 0;
      const letter = at(cx, cy);
      if (letter === answer[i]) count++;
      else if (letter || at(cx + dy, cy + dx) || at(cx - dy, cy - dx)) return 0;
    }
    return count;
  };
  const place = (s: Spot, count: number) => {
    [...s.entry.answer].forEach((l, i) => {
      const cell = (s.y + (s.isAcross ? 0 : i)) * n + s.x + (s.isAcross ? i : 0);
      grid.set(cell, l);
      taken[s.isAcross ? 'across' : 'down'].add(cell);
    });
    spots.push(s);
    crossings += count;
  };

  const [first, ...rest] = pool;
  place({ entry: first, x: Math.floor((n - first.answer.length) / 2), y: Math.floor(n / 2), isAcross: true }, 0);
  for (let queue = rest; queue.length && spots.length < target; ) {
    const later: Entry[] = [];
    for (const entry of queue) {
      if (spots.length >= target) break;
      let best: { spot: Spot; count: number } | undefined;
      for (const [key, letter] of grid) {
        for (let i = 0; i < entry.answer.length; i++) {
          if (entry.answer[i] !== letter) continue;
          const [cx, cy] = [key % n, Math.floor(key / n)];
          for (const spot of [{ entry, x: cx - i, y: cy, isAcross: true }, { entry, x: cx, y: cy - i, isAcross: false }]) {
            const count = crossingsAt(spot);
            if (count > (best?.count ?? 0)) best = { spot, count };
          }
        }
      }
      if (best) place(best.spot, best.count);
      else later.push(entry);
    }
    if (later.length === queue.length) break;
    queue = later;
  }
  return { spots, crossings };
}

export function createCrossword(entries: Entry[], size: CrosswordSize, id: string, last?: CrosswordGame | null, random = Math.random): CrosswordGame {
  const rule = CROSSWORD_SIZES.find((s) => s.id === size)!;
  const recent = [...(last?.recent ?? []), ...(last?.words.map((w) => w.answer) ?? [])].slice(-REMEMBERED);
  const avoid = new Set(recent);
  const usable = entries.filter((e) => e.answer.length <= rule.grid && !avoid.has(e.answer));
  const short = usable.filter((e) => e.answer.length < LONG);
  const long = usable.filter((e) => e.answer.length >= LONG);
  let best: ReturnType<typeof layOut> | undefined;
  for (let attempt = 0; attempt < 100 && (attempt < 12 || best!.spots.length < rule.words); attempt++) {
    // Long words first: they fit nowhere once the grid is full.
    const pool = [...shuffle(long, random).slice(0, Math.ceil(rule.words / 3)), ...shuffle(short, random).slice(0, rule.words * 6)];
    const next = layOut(pool, rule.words, rule.grid);
    if (!best || next.spots.length > best.spots.length || (next.spots.length === best.spots.length && next.crossings > best.crossings)) best = next;
  }

  const { spots } = best!;
  const endOf = (s: Spot) => [s.x + (s.isAcross ? s.entry.answer.length : 1), s.y + (s.isAcross ? 1 : s.entry.answer.length)];
  const left = Math.min(...spots.map((s) => s.x));
  const top = Math.min(...spots.map((s) => s.y));
  const width = Math.max(...spots.map((s) => endOf(s)[0])) - left;
  const height = Math.max(...spots.map((s) => endOf(s)[1])) - top;
  const cellsOf = (s: Spot) => [...s.entry.answer].map((_, i) => (s.y - top + (s.isAcross ? 0 : i)) * width + s.x - left + (s.isAcross ? i : 0));
  const starts = [...new Set(spots.map((s) => cellsOf(s)[0]))].sort((a, b) => a - b);
  const words = spots
    .map((s) => ({ ...s.entry, isAcross: s.isAcross, cells: cellsOf(s), number: starts.indexOf(cellsOf(s)[0]) + 1 }))
    .sort((a, b) => Number(b.isAcross) - Number(a.isAcross) || a.number - b.number);
  return { id, size, width, height, words, letters: {}, isDone: false, recent };
}

/** Right letter of every used cell. */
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

/** Word through a cell, in the wanted direction if there is one. */
export function wordAt(game: CrosswordGame, cell: number, isAcross: boolean): PlacedWord | undefined {
  const through = game.words.filter((w) => w.cells.includes(cell));
  return through.find((w) => w.isAcross === isAcross) ?? through[0];
}
