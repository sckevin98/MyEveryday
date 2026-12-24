import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { DateInput } from '@astryxdesign/core/DateInput';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { formatDecimal, selectAll } from '../../shared/numberField';
import { formatDay } from '../fitness/lib';
import { todayKey } from '../habits/lib';
import { formatChange, formatWeight, lastDays, type WeightEntry, withTrend } from './lib';
import { deleteWeight, saveWeight, useWeights } from './store';
import { WeightChart } from './WeightChart';

type ISODate = NonNullable<React.ComponentProps<typeof DateInput>['value']>;

function EntryForm({ entries }: { entries: WeightEntry[] }) {
  const today = todayKey();
  const [date, setDate] = useState(today);
  const [typed, setTyped] = useState<number>();
  const saved = entries.find((e) => e.date === date)?.kg;
  const kg = typed ?? saved ?? entries[entries.length - 1]?.kg ?? 75;
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <div className="weight-form">
          <NumberInput label="Gewicht (kg)" size="lg" value={kg} min={20} max={400} formatValue={formatDecimal} onFocus={selectAll} onChange={setTyped} />
          <DateInput
            label="Tag"
            size="lg"
            value={date as ISODate}
            max={today as ISODate}
            onChange={(d) => {
              if (!d) return;
              setDate(d);
              setTyped(undefined);
            }}
          />
        </div>
        <Button
          label={saved === undefined ? 'Eintragen' : 'Ändern'}
          variant="primary"
          width="100%"
          clickAction={async () => {
            await saveWeight({ date, kg });
            setTyped(undefined);
          }}
        />
      </VStack>
    </Card>
  );
}

export function WeightScreen() {
  const entries = useWeights();
  const [range, setRange] = useState('30');
  const [showsAll, setShowsAll] = useState(false);
  if (!entries) return null;

  const all = withTrend(entries);
  const shown = lastDays(all, todayKey(), Number(range) || undefined);
  const newest = [...entries].reverse();

  return (
    <VStack gap={4}>
      <Heading level={1}>Gewicht</Heading>
      <EntryForm entries={entries} />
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
                  <IconButton label={`Eintrag vom ${formatDay(e.date)} löschen`} size="sm" variant="ghost" icon={<X size={14} />} onClick={() => confirm('Diesen Eintrag löschen?') && void deleteWeight(e.date)} />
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
