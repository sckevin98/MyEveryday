import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import type { Undo } from '../../shared/undoable';
import { todayKey } from '../habits/lib';
import { deleteEntry, saveEntry } from '../planner/store';
import { KNOWLEDGE_KEY, type KnowledgeCard, type KnowledgeState, parseState } from './lib';

export const readKnowledge = async (): Promise<KnowledgeState> => parseState((await db.meta.get(KNOWLEDGE_KEY))?.value);

export const useKnowledge = (): KnowledgeState | undefined => useLiveQuery(readKnowledge);

/** Reads and writes in one transaction, so quick taps never overwrite each other. */
export async function updateKnowledge(change: (s: KnowledgeState) => KnowledgeState): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    const before = await readKnowledge();
    const after = change(before);
    if (after !== before) await db.meta.put({ key: KNOWLEDGE_KEY, value: JSON.stringify(after) });
  });
}

/** Puts the tip of a card into today's plan. Undefined when it is already there. */
export async function planTip({ id, action }: KnowledgeCard): Promise<Undo | undefined> {
  const date = todayKey();
  const entryId = `tip-${id}-${date}`;
  if (!action || (await db.planEntries.get(entryId))) return undefined;
  await saveEntry({ id: entryId, date, title: action, duration: 60, isImportant: false, done: false });
  return () => deleteEntry(entryId);
}
