import { useLiveQuery } from 'dexie-react-hooks';
import { db, exportBackup } from '../db';
import { addDays, dateKey, keyToDate, todayKey } from '../features/habits/lib';

const LAST_KEY = 'backup.last';
const SNOOZE_KEY = 'backup.snoozedUntil';
const REMIND_AFTER_DAYS = 7;

const markDone = () => db.meta.put({ key: LAST_KEY, value: todayKey() });
const inDays = (from: string, days: number) => dateKey(addDays(keyToDate(from), days));

/** Asks the browser not to evict the database when storage runs low. */
export const keepStorage = () => void navigator.storage?.persist?.().catch(() => false);

async function buildJson(): Promise<string> {
  return JSON.stringify(await exportBackup(), null, 2);
}

export async function downloadBackup(): Promise<void> {
  const url = URL.createObjectURL(new Blob([await buildJson()], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `myeveryday-backup-${todayKey()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  await markDone();
}

// Chrome claims it can share .json but then refuses, so the shared file is a .txt. The import reads both.
const shareFile = (json: string) => new File([json], `myeveryday-backup-${todayKey()}.txt`, { type: 'text/plain' });

/** Phones and tablets only; on a laptop a download is the simpler way. */
export const canShareBackup = () => matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [shareFile('')] });

/** Opens the share sheet where there is one, otherwise downloads. */
export async function saveBackup(): Promise<void> {
  if (!canShareBackup()) return downloadBackup();
  try {
    await navigator.share({ files: [shareFile(await buildJson())] });
    await markDone();
  } catch (e) {
    if ((e as Error).name !== 'AbortError') await downloadBackup(); // AbortError: closed without sharing
  }
}

export const snoozeBackup = () => db.meta.put({ key: SNOOZE_KEY, value: inDays(todayKey(), 1) });

export interface BackupState {
  last?: string;
  isDue: boolean;
}

export function useBackupState(): BackupState | undefined {
  const today = todayKey();
  return useLiveQuery(async () => {
    const value = async (key: string) => (await db.meta.get(key))?.value;
    const last = await value(LAST_KEY);
    const since = last ?? (await value('game.startDate')) ?? today;
    const snoozed = (await value(SNOOZE_KEY)) ?? '';
    return { last, isDue: today >= inDays(since, REMIND_AFTER_DAYS) && today >= snoozed };
  }, [today]);
}
