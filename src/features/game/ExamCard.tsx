import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { daysLeft } from './daysLeft';
import type { RankState } from './exam';

/** The way to the next rank. `level` is the current overall level. */
export function ExamCard({ state, level }: { state: RankState; level: number }) {
  const { rank, next, isOpen, isUnlocked, isPassedThisWeek, goals, weekEnd } = state;

  if (isOpen && next) {
    return (
      <Card padding={4}>
        <VStack gap={3}>
          <HStack justify="between" align="center" gap={2}>
            <Heading level={2}>Rangprüfung: Rang {next.rank}</Heading>
            <Text type="supporting" size="xsm">{daysLeft(weekEnd)}</Text>
          </HStack>
          {goals.map((g) => (
            <ProgressBar
              key={g.label}
              label={g.label}
              value={g.done}
              max={g.needed}
              hasValueLabel
              formatValueLabel={(v, m) => `${v} / ${m}`}
              variant={g.done >= g.needed ? 'success' : 'accent'}
            />
          ))}
          <Text type="supporting" size="xsm">
            Schaffe alles in einer Woche. Klappt es nicht, kostet dich das nichts: Am Montag beginnt die Prüfung neu.
          </Text>
        </VStack>
      </Card>
    );
  }

  const outlook = !next
    ? 'Höchster Rang erreicht. Hier gibt es nichts mehr zu tun.'
    : isUnlocked
      ? `Die Prüfung für Rang ${next.rank} beginnt am Montag.`
      : `Prüfung für Rang ${next.rank} ab Level ${next.minLevel}, du bist auf Level ${level}.`;

  return (
    <Card padding={4}>
      <VStack gap={1}>
        {isPassedThisWeek && <Text weight="semibold">Prüfung bestanden: Du hast jetzt Rang {rank.rank}.</Text>}
        <Text type="supporting" size="sm">{outlook}</Text>
      </VStack>
    </Card>
  );
}
