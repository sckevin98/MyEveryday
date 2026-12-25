import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import { trainingDays } from '../fitness/lib';
import { LINKED_HABIT_KEY } from '../fitness/store';
import { gameDays } from '../games/lib';
import { type DateKey, todayKey } from '../habits/lib';
import { knowledgeDays } from '../knowledge/lib';
import { readKnowledge } from '../knowledge/store';
import { nutritionDays } from '../nutrition/lib';
import { readGoals } from '../nutrition/store';
import { plannerDays } from '../planner/lib';
import { type BossFight, computeBattles, fightKey } from './boss';
import { computeProgress, type Progress } from './engine';
import { cleanEquipped, collect, type EquipEntry, type Equipped, equipDate, gearOn, type OwnedItem, type Slot, withEquipped } from './loot';
import { computeRank, type RankState } from './exam';
import { computeStreak, type Streak } from './streak';

const START_KEY = 'game.startDate';
const EQUIP_KEY = 'game.equipment';
/** Keys of the fights whose chest was opened. */
const CHESTS_KEY = 'game.openedChests';

async function readOpened(): Promise<string[]> {
  const row = await db.meta.get(CHESTS_KEY);
  return row ? (JSON.parse(row.value) as string[]) : [];
}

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
  streak: Streak;
  /** Won fights whose chest is still closed, oldest first. */
  chests: BossFight[];
  /** Items from opened chests. */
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
      knowledge: knowledgeDays(await readKnowledge()),
      startDate: start.value,
      today: todayKey(),
    });
    const today = todayKey();
    const history = await readEquipHistory();
    const { weekly: fights, daily: dailyFights, owned, gear } = computeBattles(progress.events, start.value, today, history);
    const exam = computeRank({ events: progress.events, fights, startDate: start.value, today });
    // The level alone no longer grants a rank, it only unlocks the exam.
    const wins = [...fights, ...dailyFights].filter((f) => f.beatenOn);
    const date = equipDate(wins.map((f) => f.beatenOn), today);
    const equipped = cleanEquipped(gearOn(history, date), owned);
    const opened = new Set(await readOpened());
    const chests = wins.filter((f) => !opened.has(fightKey(f))).sort((a, b) => a.beatenOn!.localeCompare(b.beatenOn!));
    const found = collect(wins.flatMap((f) => (f.drop && opened.has(fightKey(f)) ? [f.drop] : [])));
    // Worn since before there were chests: stays visible even if its chest is still closed.
    const worn = owned.filter((i) => equipped[i.slot] === i.id && !found.some((f) => f.id === i.id));
    return {
      ...progress,
      rank: exam.rank,
      fights,
      dailyFights,
      exam,
      streak: computeStreak(progress.events, start.value, today),
      chests,
      owned: [...found, ...worn],
      equipped,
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

export async function openChest(fight: BossFight): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    const opened = await readOpened();
    const key = fightKey(fight);
    if (!opened.includes(key)) await db.meta.put({ key: CHESTS_KEY, value: JSON.stringify([...opened, key]) });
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
