import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { IconButton } from '@astryxdesign/core/IconButton';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { formatDecimal } from '../../shared/numberField';
import { useUndo } from '../../shared/undo';
import type { DateKey } from '../habits/lib';
import { FoodPicker, FoodRow } from './FoodPicker';
import { formatKcal, type Meal, mealDetail, type Slot, SLOTS, sumNutrients } from './lib';
import { logItems, logMeal, useMeals } from './store';

interface Props {
  date: DateKey;
  slot: Slot;
  onClose: () => void;
  /** Opened from outside the diary: the meal is only a guess by time of day, so it can be changed. */
  isQuick?: boolean;
  /** Opens the camera right away and closes after one product. */
  isScan?: boolean;
}

/** Adds foods and saved meals to one slot of a day. */
export function AddDialog({ date, slot: initialSlot, onClose, isQuick, isScan }: Props) {
  const showUndo = useUndo();
  const meals = useMeals() ?? [];
  const [slot, setSlot] = useState(initialSlot);
  const [added, setAdded] = useState(0);
  const [portion, setPortion] = useState<Meal>();
  const [factor, setFactor] = useState('1');
  const label = SLOTS.find((s) => s.id === slot)?.label;
  const log = async (meal: Meal, f: number) => {
    showUndo(`${meal.name} eingetragen`, await logMeal(date, slot, meal, f));
    onClose();
  };

  return (
    <Dialog isOpen onOpenChange={(open) => !open && onClose()} variant="fullscreen">
      <DialogHeader title={isQuick ? 'Essen eintragen' : label} onOpenChange={(open) => !open && onClose()} />
      <div className="dialog-scroll">
        {isQuick && (
          <SegmentedControl label="Mahlzeit" value={slot} onChange={(v) => setSlot(v as Slot)} layout="fill" size="sm" className="slot-choice">
            {SLOTS.map((s) => <SegmentedControlItem key={s.id} value={s.id} label={s.label.replace('essen', '')} />)}
          </SegmentedControl>
        )}
        {portion ? (
          <VStack gap={4}>
            <Text weight="semibold">{portion.name}</Text>
            <SegmentedControl label="Portion" value={factor} onChange={setFactor} layout="fill">
              {['0.5', '1', '1.5', '2'].map((f) => <SegmentedControlItem key={f} value={f} label={`${formatDecimal(Number(f))} x`} />)}
            </SegmentedControl>
            <Text>{formatKcal(sumNutrients(portion.items).kcal * Number(factor))}</Text>
            <Button label="Eintragen" variant="primary" width="100%" onClick={() => void log(portion, Number(factor))} />
            <Button label="Zurück" variant="ghost" width="100%" onClick={() => setPortion(undefined)} />
          </VStack>
        ) : (
          <FoodPicker
            startsWithScan={isScan}
            onPick={async (item) => {
              const undo = await logItems(date, slot, [item]);
              if (isScan) onClose();
              else setAdded((n) => n + 1);
              showUndo(`${item.name} eingetragen`, async () => {
                await undo();
                setAdded((n) => n - 1);
              });
            }}
            renderTop={(needle) => {
              const shown = meals.filter((m) => m.name.toLowerCase().includes(needle));
              return shown.length > 0 && (
                <VStack gap={2}>
                  <Text type="supporting" size="sm">Deine Mahlzeiten</Text>
                  {shown.map((m) => (
                    <FoodRow
                      key={m.id}
                      title={m.name}
                      detail={mealDetail(m)}
                      onClick={() => { setFactor('1'); setPortion(m); }}
                      action={<IconButton label={`${m.name} eintragen`} variant="primary" size="sm" icon={<Plus size={16} />} onClick={() => void log(m, 1)} />}
                    />
                  ))}
                </VStack>
              );
            }}
          />
        )}
      </div>
      {added > 0 && (
        <div className="dialog-footer">
          <Text type="supporting">{added} hinzugefügt</Text>
          <Button label="Fertig" variant="primary" onClick={onClose} />
        </div>
      )}
    </Dialog>
  );
}
