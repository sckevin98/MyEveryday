import type { Table } from 'dexie';

/** Reverts one write. Store functions that log or delete return it. */
export type Undo = () => Promise<unknown>;

export async function deleteRow<T>(table: Table<T, string>, key: string): Promise<Undo> {
  const row = await table.get(key);
  await table.delete(key);
  return async () => row && table.put(row);
}
