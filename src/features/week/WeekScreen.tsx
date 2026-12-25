import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { db } from '../../db';
import { useProgress } from '../game/store';
import { type DateKey, keyToDate, todayKey } from '../habits/lib';
import { readKnowledge } from '../knowledge/store';
import { formatInt, formatKcal } from '../nutrition/lib';
import { readGoals } from '../nutrition/store';
import { shiftDay, weekOf } from '../planner/lib';
import { weekStats, type WeekStats } from './lib';

const ROWS: { title: string; rows: { label: string; value: (s: WeekStats) => string }[] }[] = [
  {
    title: 'Körper',
    rows: [
      { label: 'Trainings', value: (s) => String(s.trainings) },
      { label: 'Bewegtes Gewicht', value: (s) => `${formatInt(s.volumeKg)} kg` },
      { label: 'Neue Rekorde', value: (s) => String(s.records) },
      { label: 'Kalorien im Schnitt', value: (s) => (s.avgKcal === undefined ? '–' : formatKcal(s.avgKcal)) },
      { label: 'Tage mit Eiweißziel', value: (s) => String(s.proteinDays) },
    ],
  },
  {
    title: 'Alltag',
    rows: [
      { label: 'Habits erledigt', value: (s) => `${s.habitsDone} von ${s.habitsDue}` },
      { label: 'Aufgaben erledigt', value: (s) => String(s.tasksDone) },
      { label: 'Spiele gelöst', value: (s) => String(s.games) },
      { label: 'Wissenskarten gelesen', value: (s) => String(s.cardsRead) },
    ],
  },
];

const formatShort = (date: DateKey) => keyToDate(date).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });

export function WeekScreen() {
  const today = todayKey();
  const [date, setDate] = useState(today);
  const progress = useProgress();
  const data = useLiveQuery(async () => ({
    habits: await db.habits.toArray(),
    workouts: await db.workouts.toArray(),
    diary: await db.diary.toArray(),
    goals: await readGoals(),
    tasks: await db.planEntries.toArray(),
    reviews: await db.reviews.toArray(),
    games: [...(await db.solvedPuzzles.toArray()), ...(await db.solvedGames.toArray())],
    cardsRead: (await readKnowledge()).days,
  }));
  if (!progress || !data) return null;

  const week = weekOf(date);
  const isCurrent = week.includes(today);
  const input = { ...data, events: progress.events, today };
  const now = weekStats(week, input);
  const before = weekStats(weekOf(shiftDay(date, -7)), input);

  return (
    <VStack gap={4}>
      <HStack justify="between" align="center" gap={2}>
        <div className="card-title">
          <Text type="supporting">{formatShort(week[0])} bis {formatShort(week[6])}{isCurrent && ' · läuft noch'}</Text>
          <Heading level={1}>Woche</Heading>
        </div>
        <IconButton label="Woche zurück" icon={<ChevronLeft size={18} />} onClick={() => setDate(shiftDay(date, -7))} />
        <IconButton label="Woche vor" icon={<ChevronRight size={18} />} isDisabled={isCurrent} onClick={() => setDate(shiftDay(date, 7))} />
      </HStack>
      <Card padding={4}>
        <VStack gap={0.5}>
          <Heading level={2}>{formatInt(now.xp)} XP</Heading>
          <Text type="supporting" size="sm">Vorwoche {formatInt(before.xp)} XP</Text>
        </VStack>
      </Card>
      {ROWS.map(({ title, rows }) => (
        <Card key={title} padding={4}>
          <div className="stat-table">
            <Text weight="semibold">{title}</Text>
            <Text type="supporting" size="xsm">Woche</Text>
            <Text type="supporting" size="xsm">Vorwoche</Text>
            {rows.map((r) => (
              <div key={r.label} className="set-row">
                <Text size="sm">{r.label}</Text>
                <Text size="sm" weight="semibold" hasTabularNumbers>{r.value(now)}</Text>
                <Text size="sm" type="supporting" hasTabularNumbers>{r.value(before)}</Text>
              </div>
            ))}
          </div>
        </Card>
      ))}
      {now.gratitude.length > 0 && (
        <Card padding={4}>
          <VStack gap={2}>
            <Text weight="semibold">Dafür warst du dankbar</Text>
            {now.gratitude.map((g, i) => <Text key={i} size="sm">{g}</Text>)}
          </VStack>
        </Card>
      )}
    </VStack>
  );
}
