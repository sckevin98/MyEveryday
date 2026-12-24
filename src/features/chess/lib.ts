// Pure puzzle helpers without the rules engine, so the app start does not load chess.js.
import type { ChessDay } from '../game/engine.ts';
import type { DateKey } from '../habits/lib.ts';

export const MATES = [1, 2, 3, 4, 5];

export interface Puzzle {
  id: string;
  /** Position before the opponent's move that allows the mate. */
  fen: string;
  /** Opponent first, then alternating, like `e2e4` or `e7e8q`. */
  moves: string[];
  rating: number;
  mateIn: number;
}

export interface SolvedPuzzle {
  id: string;
  date: DateKey;
  mateIn: number;
  /** Solved without a wrong move or a hint. */
  isClean: boolean;
}

export const LEVELS = [
  { id: 'all', label: 'Alle' },
  { id: 'easy', label: 'Leicht' },
  { id: 'medium', label: 'Mittel' },
  { id: 'hard', label: 'Schwer' },
] as const;

export type Level = (typeof LEVELS)[number]['id'];

export function parsePuzzles(text: string, mateIn: number): Puzzle[] {
  return text.split(/\r?\n/).filter(Boolean).map((line) => {
    const [id, fen, moves, rating] = line.split('|');
    return { id, fen, moves: moves.split(' '), rating: Number(rating), mateIn };
  });
}

/** `puzzles` are sorted by rating; each level is one third of them. */
export function ofLevel(puzzles: Puzzle[], level: Level): Puzzle[] {
  if (level === 'all') return puzzles;
  const third = Math.ceil(puzzles.length / 3);
  const from = { easy: 0, medium: third, hard: 2 * third }[level];
  return puzzles.slice(from, from + third);
}

/** A random puzzle, new ones first. Once all are solved they come around again. */
export function pickPuzzle(puzzles: Puzzle[], solved: Set<string>, currentId?: string, random = Math.random): Puzzle {
  const others = puzzles.filter((p) => p.id !== currentId);
  const fresh = others.filter((p) => !solved.has(p.id));
  const pool = fresh.length ? fresh : others;
  return pool[Math.floor(random() * pool.length)];
}

/** Own moves left until mate when `ply` moves of the puzzle are played. */
export const movesLeft = (puzzle: Puzzle, ply: number) => Math.ceil((puzzle.moves.length - ply) / 2);

export function chessDays(solved: SolvedPuzzle[]): ChessDay[] {
  const count = new Map<DateKey, number>();
  for (const s of solved) count.set(s.date, (count.get(s.date) ?? 0) + 1);
  return [...count].map(([date, n]) => ({ date, solved: n }));
}
