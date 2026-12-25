import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useUndo } from '../../shared/undo';
import { formatDay } from '../fitness/lib';
import { todayKey } from '../habits/lib';
import { formatChange, formatWeight, lastDays, withTrend } from './lib';
import { deleteWeight, useWeights } from './store';
import { WeightChart } from './WeightChart';
import { WeightForm } from './WeightForm';

export function WeightScreen() {
  const entries = useWeights();
  const showUndo = useUndo();
  const [range, setRange] = useState('30');
  const [showsAll, setShowsAll] = useState(false);
  if (!entries) return null;

  const all = withTrend(entries);
  const shown = lastDays(all, todayKey(), Number(range) || undefined);
  const newest = [...entries].reverse();

  return (
    <VStack gap={4}>
      <Heading level={1}>Gewicht</Heading>
      <Card padding={0}>
        <WeightForm />
      </Card>
      {all.length > 0 && (
        <Card padding={4}>
          <VStack gap={4}>
            <SegmentedControl label="Zeitraum" value={range} onChange={setRange} layout="fill" size="sm">
              <SegmentedControlItem value="30" label="30 Tage" />
              <SegmentedControlItem value="90" label="90 Tage" />
              <SegmentedControlItem value="0" label="Alles" />
            </SegmentedControl>
            {shown.length < 2 ? (
              <Text type="supporting">Ab zwei Einträgen in diesem Zeitraum siehst du hier deine Kurve.</Text>
            ) : (
              <>
                <VStack gap={0.5}>
                  <Heading level={2}>{formatWeight(shown[shown.length - 1].trend)}</Heading>
                  <Text type="supporting" size="sm">Trend, {formatChange(shown[shown.length - 1].trend - shown[0].trend)} seit {formatDay(shown[0].date)}</Text>
                </VStack>
                <WeightChart points={shown} />
              </>
            )}
            <Text type="supporting" size="xsm">Einzelne Tage schwanken durch Wasser und Essen um 1 bis 2 kg. Der Trend zeigt, was wirklich passiert.</Text>
          </VStack>
        </Card>
      )}
      {newest.length > 0 && (
        <Card padding={3}>
          <VStack gap={1}>
            {newest.slice(0, showsAll ? undefined : 7).map((e) => (
              <HStack key={e.date} justify="between" align="center" gap={2}>
                <Text type="supporting" size="sm">{formatDay(e.date)}</Text>
                <HStack gap={1} align="center">
                  <Text hasTabularNumbers>{formatWeight(e.kg)}</Text>
                  <IconButton label={`Eintrag vom ${formatDay(e.date)} löschen`} size="sm" variant="ghost" icon={<X size={14} />} onClick={async () => showUndo(`${formatWeight(e.kg)} gelöscht`, await deleteWeight(e.date))} />
                </HStack>
              </HStack>
            ))}
            {newest.length > 7 && !showsAll && <Button label="Alle zeigen" variant="ghost" size="sm" onClick={() => setShowsAll(true)} />}
          </VStack>
        </Card>
      )}
    </VStack>
  );
}
