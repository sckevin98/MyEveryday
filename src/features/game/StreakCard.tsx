import { Card } from '@astryxdesign/core/Card';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { StreakFlame } from './StreakFlame';
import type { Streak } from './streak';

const inDays = (n: number) => (n === 1 ? '1 Tag' : `${n} Tage`);

export function StreakCard({ streak }: { streak: Streak }) {
  const { days, best, isActiveToday, isShielded } = streak;
  return (
    <Card padding={4}>
      <HStack gap={3} align="center">
        <StreakFlame isLit={isActiveToday} size={40} />
        <VStack gap={0.5}>
          <Text weight="semibold">{days ? `${inDays(days)} in Folge` : 'Noch keine Serie'}</Text>
          <Text type="supporting" size="sm">
            {isActiveToday ? 'Heute zählt schon.' : 'Hake heute etwas ab, dann brennt die Flamme.'} Rekord: {inDays(best)}
          </Text>
          <Text type="supporting" size="xsm">
            Ein Aussetzer pro Woche ist frei. {isShielded ? 'Diese Woche hast du ihn noch.' : 'Diese Woche ist er verbraucht.'}
          </Text>
        </VStack>
      </HStack>
    </Card>
  );
}
