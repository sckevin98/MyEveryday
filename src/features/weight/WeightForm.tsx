import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { DateInput } from '@astryxdesign/core/DateInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { VStack } from '@astryxdesign/core/Stack';
import { formatDecimal, selectAll } from '../../shared/numberField';
import { useUndo } from '../../shared/undo';
import { todayKey } from '../habits/lib';
import { formatWeight } from './lib';
import { saveWeight, useWeights } from './store';

type ISODate = NonNullable<React.ComponentProps<typeof DateInput>['value']>;

export function WeightForm({ onSaved }: { onSaved?: () => void }) {
  const entries = useWeights();
  const showUndo = useUndo();
  const today = todayKey();
  const [date, setDate] = useState(today);
  const [typed, setTyped] = useState<number>();
  if (!entries) return null;
  const saved = entries.find((e) => e.date === date)?.kg;
  const kg = typed ?? saved ?? entries[entries.length - 1]?.kg ?? 75;
  return (
    <VStack gap={3} padding={4}>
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
          showUndo(`${formatWeight(kg)} eingetragen`, await saveWeight({ date, kg }));
          setTyped(undefined);
          onSaved?.();
        }}
      />
    </VStack>
  );
}
