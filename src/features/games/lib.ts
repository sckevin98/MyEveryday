// Shared by all games: what was solved, and what a day of playing is worth.
import type { SolvedPuzzle } from '../chess/lib.ts';
import type { GameDay } from '../game/engine.ts';
import type { DateKey } from '../habits/lib.ts';

export interface SolvedGame {
  id: string;
  date: DateKey;
  game: 'sudoku' | 'crossword';
  level: string;
  /** Playing time, if the game takes it and no help was used. */
  seconds?: number;
}

export function gameDays(puzzles: SolvedPuzzle[], games: SolvedGame[]): GameDay[] {
  const days = new Map<DateKey, GameDay>();
  const day = (date: DateKey) => {
    const d = days.get(date) ?? { date, quick: 0, long: 0 };
    days.set(date, d);
    return d;
  };
  for (const p of puzzles) day(p.date).quick++;
  for (const g of games) day(g.date).long++;
  return [...days.values()];
}
