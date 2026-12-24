import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import { todayKey } from '../habits/lib';
import type { Level, Puzzle, SolvedPuzzle } from './lib';

const SETTINGS_KEY = 'chess.settings';

export interface ChessSettings {
  /** 0 mixes all. */
  mateIn: number;
  level: Level;
}

export const useSolved = (): SolvedPuzzle[] | undefined => useLiveQuery(() => db.solvedPuzzles.toArray());

export function useChessSettings(): ChessSettings | undefined {
  return useLiveQuery(async () => {
    const row = await db.meta.get(SETTINGS_KEY);
    return row ? (JSON.parse(row.value) as ChessSettings) : { mateIn: 0, level: 'all' };
  });
}

export async function saveChessSettings(settings: ChessSettings): Promise<void> {
  await db.meta.put({ key: SETTINGS_KEY, value: JSON.stringify(settings) });
}

/** A repeated puzzle keeps its first result, so past days never change. */
export async function saveSolved(puzzle: Puzzle, isClean: boolean): Promise<void> {
  await db.transaction('rw', db.solvedPuzzles, async () => {
    if (await db.solvedPuzzles.get(puzzle.id)) return;
    await db.solvedPuzzles.add({ id: puzzle.id, date: todayKey(), mateIn: puzzle.mateIn, isClean });
  });
}
