import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { IconButton } from '@astryxdesign/core/IconButton';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { formatDecimal, selectAll } from '../../shared/numberField';
import { useUndo } from '../../shared/undo';
import { FoodPicker } from './FoodPicker';
import { type FoodItem, formatKcal, formatMacros, sumNutrients, withGrams } from './lib';
import { deleteMeal, saveMeal } from './store';

/** Creates or edits a saved meal. Without an id the given items are only a starting point. */
export function MealEditor({ initial, onClose }: { initial: { id?: string; name: string; items: FoodItem[] }; onClose: () => void }) {
  const showUndo = useUndo();
  const [name, setName] = useState(initial.name);
  const [items, setItems] = useState(initial.items);
  const [isPicking, setPicking] = useState(false);
  const total = sumNutrients(items);
  const close = () => (isPicking ? setPicking(false) : onClose());

  return (
    <Dialog isOpen onOpenChange={(open) => !open && close()} variant="fullscreen" purpose="form">
      <DialogHeader title={isPicking ? 'Zutat hinzufügen' : initial.id ? 'Mahlzeit bearbeiten' : 'Neue Mahlzeit'} onOpenChange={(open) => !open && close()} />
      <div className="dialog-scroll">
        {isPicking ? (
          <FoodPicker
            onPick={(item) => {
              setItems((s) => [...s, item]);
              setPicking(false);
            }}
          />
        ) : (
          <VStack gap={4}>
            <TextInput label="Name der Mahlzeit" value={name} onChange={setName} placeholder="z. B. Mein Porridge" />
            {items.map((item, i) => (
              <Card key={i} padding={3}>
                <HStack gap={2} align="center">
                  <div className="card-title">
                    <Text size="sm" weight="semibold" maxLines={2}>{item.name}</Text>
                    <Text type="supporting" size="xsm">{formatKcal(item.nutrients.kcal)}</Text>
                  </div>
                  {item.grams && (
                    <NumberInput
                      label={`Menge ${item.name}`}
                      isLabelHidden
                      units="g"
                      width={110}
                      value={item.grams}
                      min={1}
                      max={5000}
                      formatValue={formatDecimal}
                      onFocus={selectAll}
                      onChange={(g) => setItems((s) => s.map((x, j) => (j === i ? withGrams(x, g) : x)))}
                    />
                  )}
                  <IconButton label={`${item.name} entfernen`} variant="ghost" icon={<X size={16} />} onClick={() => setItems((s) => s.filter((_, j) => j !== i))} />
                </HStack>
              </Card>
            ))}
            <Button label="Zutat hinzufügen" icon={<Plus size={16} />} width="100%" onClick={() => setPicking(true)} />
            {items.length > 0 && <Text weight="semibold">{formatKcal(total.kcal)} · {formatMacros(total)}</Text>}
          </VStack>
        )}
      </div>
      {!isPicking && (
        <div className="dialog-footer">
          {initial.id ? (
            <Button
              label="Löschen"
              variant="destructive"
              clickAction={async () => {
                showUndo(`Mahlzeit „${initial.name}“ gelöscht`, await deleteMeal(initial.id!));
                onClose();
              }}
            />
          ) : <span />}
          <Button
            label="Speichern"
            variant="primary"
            isDisabled={!name.trim() || !items.length}
            clickAction={async () => {
              await saveMeal({ id: initial.id, name: name.trim(), items });
              onClose();
            }}
          />
        </div>
      )}
    </Dialog>
  );
}
