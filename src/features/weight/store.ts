import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import { deleteRow, type Undo } from '../../shared/undoable';
import type { DateKey } from '../habits/lib';
import type { WeightEntry } from './lib';

/** Oldest first. */
export const useWeights = (): WeightEntry[] | undefined => useLiveQuery(() => db.weights.orderBy('date').toArray());

/** One value per day; saving again replaces it, and undo brings the old one back. */
export async function saveWeight(entry: WeightEntry): Promise<Undo> {
  const before = await db.weights.get(entry.date);
  await db.weights.put(entry);
  return () => (before ? db.weights.put(before) : db.weights.delete(entry.date));
}

export const deleteWeight = (date: DateKey): Promise<Undo> => deleteRow(db.weights, date);
