import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import type { DateKey } from '../habits/lib';
import type { WeightEntry } from './lib';

/** Oldest first. */
export const useWeights = (): WeightEntry[] | undefined => useLiveQuery(() => db.weights.orderBy('date').toArray());

export async function saveWeight(entry: WeightEntry): Promise<void> {
  await db.weights.put(entry);
}

export async function deleteWeight(date: DateKey): Promise<void> {
  await db.weights.delete(date);
}
