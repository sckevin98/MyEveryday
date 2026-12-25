import { useState } from 'react';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { IconButton } from '@astryxdesign/core/IconButton';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useUndo } from '../../shared/undo';
import { ExerciseIcon } from './ExerciseIcon';
import { ExercisePicker } from './ExercisePicker';
import type { Plan, PlanItem } from './lib';
import { deletePlan, savePlan, useExercises } from './store';

export function PlanEditor({ existing, onClose }: { existing?: Plan; onClose: () => void }) {
  const showUndo = useUndo();
  const exercises = useExercises();
  const [name, setName] = useState(existing?.name ?? '');
  const [items, setItems] = useState<PlanItem[]>(existing?.items ?? []);
  const [step, setStep] = useState(existing ? 'order' : 'pick');
  const byId = new Map(exercises?.map((e) => [e.id, e]));

  const toggle = (id: string) =>
    setItems((s) => (s.some((i) => i.exerciseId === id) ? s.filter((i) => i.exerciseId !== id) : [...s, { exerciseId: id, sets: 3 }]));
  const move = (from: number, to: number) =>
    setItems((s) => {
      const next = [...s];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });

  return (
    <Dialog isOpen onOpenChange={(open) => !open && onClose()} variant="fullscreen" purpose="form">
      <DialogHeader title={existing ? 'Plan bearbeiten' : 'Neuer Plan'} onOpenChange={(open) => !open && onClose()} />
      <div className="dialog-scroll">
        <VStack gap={4}>
          <TextInput label="Name" value={name} onChange={setName} placeholder="z. B. Push Day" />
          <SegmentedControl label="Schritt" value={step} onChange={setStep} layout="fill">
            <SegmentedControlItem value="pick" label="Übungen" />
            <SegmentedControlItem value="order" label={`Reihenfolge (${items.length})`} />
          </SegmentedControl>

          {step === 'pick' ? (
            <ExercisePicker picked={items.map((i) => i.exerciseId)} onPick={(e) => toggle(e.id)} />
          ) : (
            <VStack gap={2}>
              {items.length === 0 && <Text type="supporting">Tippe unter „Übungen“ an, was in den Plan soll.</Text>}
              {items.map((item, i) => {
                const e = byId.get(item.exerciseId);
                if (!e) return null;
                return (
                  <Card key={e.id} padding={3}>
                    <VStack gap={2}>
                      <HStack gap={3} align="center">
                        <ExerciseIcon exercise={e} size={40} />
                        <div className="card-title">
                          <Text weight="semibold">{e.name}</Text>
                        </div>
                        <IconButton label={`${e.name} entfernen`} variant="ghost" icon={<X size={16} />} onClick={() => toggle(e.id)} />
                      </HStack>
                      <HStack gap={2} align="center" justify="between">
                        <NumberInput
                          label={`Sätze ${e.name}`}
                          isLabelHidden
                          units="Sätze"
                          value={item.sets}
                          onChange={(sets) => setItems((s) => s.map((x, j) => (j === i ? { ...x, sets } : x)))}
                          min={1}
                          max={20}
                          isIntegerOnly
                          hasNumberSteppers
                          width={150}
                        />
                        <HStack gap={1}>
                          <IconButton label={`${e.name} nach oben`} icon={<ArrowUp size={16} />} isDisabled={i === 0} onClick={() => move(i, i - 1)} />
                          <IconButton label={`${e.name} nach unten`} icon={<ArrowDown size={16} />} isDisabled={i === items.length - 1} onClick={() => move(i, i + 1)} />
                        </HStack>
                      </HStack>
                    </VStack>
                  </Card>
                );
              })}
            </VStack>
          )}
        </VStack>
      </div>
      <div className="dialog-footer">
        {existing ? (
          <Button
            label="Löschen"
            variant="destructive"
            clickAction={async () => {
              showUndo(`Plan „${existing.name}“ gelöscht`, await deletePlan(existing.id));
              onClose();
            }}
          />
        ) : (
          <Text type="supporting">{items.length} ausgewählt</Text>
        )}
        <Button
          label="Speichern"
          variant="primary"
          isDisabled={!name.trim() || !items.length}
          clickAction={async () => {
            await savePlan({ id: existing?.id, name: name.trim(), items });
            onClose();
          }}
        />
      </div>
    </Dialog>
  );
}
