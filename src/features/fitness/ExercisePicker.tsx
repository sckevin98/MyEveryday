import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { ExerciseIcon } from './ExerciseIcon';
import { type Exercise, type Muscle, MUSCLES } from './lib';
import { addExercise, useExercises } from './store';

function MuscleFilter({ value, onChange, hasAll }: { value: Muscle | 'all'; onChange: (m: Muscle | 'all') => void; hasAll?: boolean }) {
  const options = [...(hasAll ? [{ id: 'all' as const, label: 'Alle' }] : []), ...MUSCLES];
  return (
    <HStack gap={1} wrap="wrap">
      {options.map((m) => (
        <ToggleButton key={m.id} label={m.label} size="sm" isPressed={value === m.id} onPressedChange={() => onChange(m.id)}>
          {m.label}
        </ToggleButton>
      ))}
    </HStack>
  );
}

function NewExercise({ initialName, onDone }: { initialName: string; onDone: (e?: Exercise) => void }) {
  const [name, setName] = useState(initialName);
  const [muscle, setMuscle] = useState<Muscle>('chest');
  return (
    <Card padding={3}>
      <VStack gap={3}>
        <TextInput label="Name der Übung" value={name} onChange={setName} />
        <MuscleFilter value={muscle} onChange={(m) => m !== 'all' && setMuscle(m)} />
        <HStack gap={2} justify="end">
          <Button label="Abbrechen" onClick={() => onDone()} />
          <Button
            label="Anlegen"
            variant="primary"
            isDisabled={!name.trim()}
            clickAction={async () => onDone(await addExercise({ name: name.trim(), muscle }))}
          />
        </HStack>
      </VStack>
    </Card>
  );
}

interface Props {
  onPick: (exercise: Exercise) => void;
  /** Ids in order; picked tiles show their position. */
  picked?: string[];
}

/** Icon grid with search and muscle filter. Tapping a tile picks the exercise. */
export function ExercisePicker({ onPick, picked = [] }: Props) {
  const exercises = useExercises();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<Muscle | 'all'>('all');
  const [isCreating, setCreating] = useState(false);
  if (!exercises) return null;

  const needle = query.trim().toLowerCase();
  const shown = exercises.filter((e) => (muscle === 'all' || e.muscle === muscle) && e.name.toLowerCase().includes(needle));

  return (
    <VStack gap={3}>
      <TextInput label="Übung suchen" isLabelHidden type="search" placeholder="Übung suchen" value={query} onChange={setQuery} hasClear />
      <MuscleFilter value={muscle} onChange={setMuscle} hasAll />
      <div className="exercise-grid">
        {shown.map((e) => {
          const position = picked.indexOf(e.id) + 1;
          return (
            <button
              key={e.id}
              type="button"
              className="exercise-tile"
              aria-pressed={position > 0}
              onClick={() => onPick(e)}
            >
              <ExerciseIcon exercise={e} />
              <Text size="xsm" justify="center">{e.name}</Text>
              {position > 0 && <span className="exercise-position">{position}</span>}
            </button>
          );
        })}
      </div>
      {shown.length === 0 && <Text type="supporting">Keine Übung gefunden.</Text>}
      {isCreating ? (
        <NewExercise
          initialName={query.trim()}
          onDone={(e) => {
            setCreating(false);
            if (!e) return;
            setQuery('');
            onPick(e);
          }}
        />
      ) : (
        <Button label="Eigene Übung anlegen" icon={<Plus size={16} />} width="100%" onClick={() => setCreating(true)} />
      )}
    </VStack>
  );
}
