import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import { todayKey } from '../habits/lib';
import type { SolvedGame } from './lib';

export const useSolvedGames = (): SolvedGame[] | undefined => useLiveQuery(() => db.solvedGames.toArray());

/** Keyed by the puzzle, so finishing one twice counts once and keeps its first day. */
export async function saveSolvedGame(game: Omit<SolvedGame, 'date'>): Promise<void> {
  await db.transaction('rw', db.solvedGames, async () => {
    if (!(await db.solvedGames.get(game.id))) await db.solvedGames.add({ ...game, date: todayKey() });
  });
}

/** The running puzzle of a game; null when none was started. Kept in `meta`, so it survives closing the app. */
export function useSavedGame<T>(key: string): T | null | undefined {
  return useLiveQuery(async () => {
    const row = await db.meta.get(key);
    return row ? (JSON.parse(row.value) as T) : null;
  }, [key]);
}

export async function saveGame<T>(key: string, state: T): Promise<void> {
  await db.meta.put({ key, value: JSON.stringify(state) });
}

/** Reads and writes in one transaction, so quick taps never overwrite each other. */
export async function updateGame<T>(key: string, change: (state: T) => T): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    const row = await db.meta.get(key);
    if (row) await db.meta.put({ key, value: JSON.stringify(change(JSON.parse(row.value) as T)) });
  });
}
