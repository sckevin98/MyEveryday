import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { formatDecimal, selectAll } from '../../shared/numberField';
import { ACTIVITIES, AIMS, estimateGoal, type Goal, MIN_KCAL } from './lib';
import { saveGoal } from './store';

export function GoalsDialog({ existing, onClose }: { existing?: Goal; onClose: () => void }) {
  const [kcal, setKcal] = useState(existing?.kcal ?? 2200);
  const [protein, setProtein] = useState(existing?.protein ?? 100);
  const [sex, setSex] = useState<string>();
  const [kg, setKg] = useState<number | null>(null);
  const [cm, setCm] = useState<number | null>(null);
  const [age, setAge] = useState<number | null>(null);
  const [activity, setActivity] = useState(ACTIVITIES[1].value);
  const [aim, setAim] = useState('0');

  return (
    <Dialog isOpen onOpenChange={(open) => !open && onClose()} variant="fullscreen" purpose="form">
      <DialogHeader title="Deine Ziele" onOpenChange={(open) => !open && onClose()} />
      <div className="dialog-scroll">
        <VStack gap={4}>
          <NumberInput label="Kalorien pro Tag" value={kcal} min={MIN_KCAL} max={8000} isIntegerOnly onFocus={selectAll} onChange={setKcal} />
          <NumberInput label="Eiweiß pro Tag (g)" value={protein} min={20} max={400} isIntegerOnly onFocus={selectAll} onChange={setProtein} />
          <Card padding={4}>
            <VStack gap={3}>
              <Text weight="semibold">Schätzen lassen</Text>
              <Text type="supporting" size="sm">Grobe Formel für gesunde Erwachsene, kein ärztlicher Rat. Diese Angaben werden nicht gespeichert.</Text>
              <SegmentedControl label="Formel für" value={sex ?? ''} onChange={setSex} layout="fill">
                <SegmentedControlItem value="male" label="Mann" />
                <SegmentedControlItem value="female" label="Frau" />
              </SegmentedControl>
              <div className="nutrient-grid">
                <NumberInput label="Gewicht (kg)" hasClear value={kg} min={35} max={300} formatValue={formatDecimal} onChange={setKg} />
                <NumberInput label="Größe (cm)" hasClear value={cm} min={120} max={230} isIntegerOnly onChange={setCm} />
                <NumberInput label="Alter" hasClear value={age} min={18} max={100} isIntegerOnly onChange={setAge} />
              </div>
              <Selector label="Bewegung" options={ACTIVITIES} value={activity} onChange={setActivity} />
              <Selector label="Ziel" options={AIMS} value={aim} onChange={setAim} />
              <Button
                label="Werte übernehmen"
                width="100%"
                isDisabled={!sex || !kg || !cm || !age}
                onClick={() => {
                  if (!kg || !cm || !age) return;
                  const goal = estimateGoal({ isMale: sex === 'male', kg, cm, age, activity: Number(activity), aim: Number(aim) });
                  setKcal(goal.kcal);
                  setProtein(goal.protein);
                }}
              />
            </VStack>
          </Card>
        </VStack>
      </div>
      <div className="dialog-footer">
        <Text type="supporting" size="sm">Gilt ab heute</Text>
        <Button
          label="Speichern"
          variant="primary"
          clickAction={async () => {
            await saveGoal({ kcal, protein });
            onClose();
          }}
        />
      </div>
    </Dialog>
  );
}
