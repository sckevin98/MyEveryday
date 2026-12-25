import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { type Area, AREAS } from './areas';

const KEY = 'nav.favorites';
export const MAX_FAVORITES = 2;
const DEFAULT = ['/fitness', '/planner'];

/** Areas pinned to the bottom bar, in the order they were picked. */
export function useFavorites(): Area[] | undefined {
  return useLiveQuery(async () => {
    const row = await db.meta.get(KEY);
    const paths = row ? (JSON.parse(row.value) as string[]) : DEFAULT;
    // Chess was an area of its own before it moved into the games.
    return paths.map((p) => (p === '/chess' ? '/games' : p)).flatMap((p) => AREAS.find((a) => a.path === p) ?? []).slice(0, MAX_FAVORITES);
  });
}

export async function setFavorites(areas: Area[]): Promise<void> {
  await db.meta.put({ key: KEY, value: JSON.stringify(areas.slice(0, MAX_FAVORITES).map((a) => a.path)) });
}
