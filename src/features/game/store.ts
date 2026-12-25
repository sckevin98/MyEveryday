import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import { trainingDays } from '../fitness/lib';
import { LINKED_HABIT_KEY } from '../fitness/store';
import { gameDays } from '../games/lib';
import { type DateKey, todayKey } from '../habits/lib';
import { nutritionDays } from '../nutrition/lib';
import { readGoals } from '../nutrition/store';
import { plannerDays } from '../planner/lib';
import { type BossFight, computeBattles } from './boss';
import { computeProgress, type Progress } from './engine';
import { cleanEquipped, type EquipEntry, type Equipped, equipDate, gearOn, type OwnedItem, type Slot, withEquipped } from './loot';
import { computeRank, type RankState } from './exam';

const START_KEY = 'game.startDate';
const EQUIP_KEY = 'game.equipment';

async function readEquipHistory(): Promise<EquipEntry[]> {
  const row = await db.meta.get(EQUIP_KEY);
  return row ? (JSON.parse(row.value) as EquipEntry[]) : [];
}

/** The leveling clock starts the first day the app runs with it, so imported history is not scored. */
export async function ensureStartDate(): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    if (!(await db.meta.get(START_KEY))) await db.meta.put({ key: START_KEY, value: todayKey() });
  });
}

export interface GameState extends Progress {
  /** One per week, oldest first; the last one is running. */
  fights: BossFight[];
  /** One per day, oldest first; the last one is today's. */
  dailyFights: BossFight[];
  exam: RankState;
  owned: OwnedItem[];
  /** What the user picked; after a win it counts from tomorrow on. */
  equipped: Equipped;
  /** Day the next change of equipment is stored under. */
  equipDate: DateKey;
  /** Works in the fight today. */
  gear: OwnedItem[];
}

export function useProgress(): GameState | undefined {
  useEffect(() => {
    void ensureStartDate();
  }, []);
  return useLiveQuery(async () => {
    const start = await db.meta.get(START_KEY);
    if (!start) return undefined;
    const progress = computeProgress({
      habits: await db.habits.toArray(),
      bonusDone: await db.bonusDone.toArray(),
      training: trainingDays(await db.workouts.toArray()),
      trainingHabitId: (await db.meta.get(LINKED_HABIT_KEY))?.value,
      planner: plannerDays(await db.planEntries.toArray(), await db.reviews.toArray()),
      nutrition: nutritionDays(await db.diary.toArray(), await readGoals()),
      games: gameDays(await db.solvedPuzzles.toArray(), await db.solvedGames.toArray()),
      startDate: start.value,
      today: todayKey(),
    });
    const today = todayKey();
    const history = await readEquipHistory();
    const { weekly: fights, daily: dailyFights, owned, gear } = computeBattles(progress.events, start.value, today, history);
    const exam = computeRank({ events: progress.events, fights, startDate: start.value, today });
    // The level alone no longer grants a rank, it only unlocks the exam.
    const date = equipDate([...fights, ...dailyFights].map((f) => f.beatenOn), today);
    return {
      ...progress,
      rank: exam.rank,
      fights,
      dailyFights,
      exam,
      owned,
      equipped: cleanEquipped(gearOn(history, date), owned),
      equipDate: date,
      gear,
    };
  });
}

export async function equip(date: DateKey, slot: Slot, itemId?: string): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    await db.meta.put({ key: EQUIP_KEY, value: JSON.stringify(withEquipped(await readEquipHistory(), date, slot, itemId)) });
  });
}

export function useBonusDoneToday(): Set<string> | undefined {
  const today = todayKey();
  return useLiveQuery(async () => {
    const rows = await db.bonusDone.where('date').equals(today).toArray();
    return new Set(rows.map((r) => r.questId));
  }, [today]);
}

export async function toggleBonus(date: DateKey, questId: string): Promise<void> {
  const key: [DateKey, string] = [date, questId];
  if (await db.bonusDone.get(key)) await db.bonusDone.delete(key);
  else await db.bonusDone.put({ date, questId });
}
