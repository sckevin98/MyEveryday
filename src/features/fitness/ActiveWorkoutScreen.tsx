import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Check, ChevronLeft, Minus, Plus, X } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useNow } from '../../shared/useNow';
import { ExerciseIcon } from './ExerciseIcon';
import { ExercisePicker } from './ExercisePicker';
import { formatClock, formatSets, lastSets, type Workout, type WorkoutExercise } from './lib';
import {
  addSet, addToWorkout, completeWorkout, deleteWorkout, extendRest, patchSet, removeFromWorkout, removeLastSet,
  skipRest, toggleSet, useFitnessSettings, useWorkouts,
} from './store';

/** Tapping a field selects its value, so typing replaces it. Deferred: the tap itself places the caret last. */
const selectAll = (e: React.FocusEvent<HTMLInputElement>) => {
  const input = e.currentTarget;
  setTimeout(() => input.select());
};
const formatDecimal = (n: number) => String(n).replace('.', ',');

function Elapsed({ since }: { since: number }) {
  return <Text type="supporting" hasTabularNumbers>{formatClock(useNow(500) - since)}</Text>;
}

/** The end time is stored, so the rest keeps running while the app is closed. */
function RestTimer({ id, until }: { id: string; until: number }) {
  const left = until - useNow(500);
  const isOver = left <= 0;
  useEffect(() => {
    if (!isOver) return;
    // Not on iOS; there the timer just disappears.
    navigator.vibrate?.([200, 100, 200]);
    void skipRest(id);
  }, [isOver, id]);
  if (isOver) return null;
  return (
    <div className="rest-bar" role="timer" aria-label="Pause">
      <Text weight="semibold" hasTabularNumbers>Pause {formatClock(left)}</Text>
      <HStack gap={2}>
        <Button label="+30 s" size="sm" onClick={() => void extendRest(id, 30)} />
        <Button label="Weiter" size="sm" variant="primary" onClick={() => void skipRest(id)} />
      </HStack>
    </div>
  );
}

function ExerciseCard({ id, entry, index, previous, restSeconds }: {
  id: string;
  entry: WorkoutExercise;
  index: number;
  previous: string;
  restSeconds: number;
}) {
  const { exercise, sets } = entry;
  const repsLabel = exercise.isTimed ? 'Sek.' : 'Wdh.';
  return (
    <Card padding={3}>
      <VStack gap={3}>
        <HStack gap={3} align="center">
          <ExerciseIcon exercise={exercise} size={44} />
          <div className="card-title">
            <Text weight="semibold">{exercise.name}</Text>
            <Text type="supporting" size="xsm">{previous ? `Letztes Mal: ${previous}` : 'Erstes Mal'}</Text>
          </div>
          <IconButton
            label={`${exercise.name} entfernen`}
            variant="ghost"
            icon={<X size={16} />}
            onClick={() => {
              if (sets.some((s) => s.done) && !confirm(`${exercise.name} mit allen Sätzen entfernen?`)) return;
              void removeFromWorkout(id, index);
            }}
          />
        </HStack>
        <div className="set-grid">
          <Text type="supporting" size="xsm">Satz</Text>
          <Text type="supporting" size="xsm">kg</Text>
          <Text type="supporting" size="xsm">{repsLabel}</Text>
          <span />
          {sets.map((s, i) => (
            <div key={i} className="set-row">
              <Text hasTabularNumbers>{i + 1}</Text>
              <NumberInput
                label={`Satz ${i + 1} Gewicht in kg`}
                isLabelHidden
                size="lg"
                width="100%"
                value={s.kg}
                min={0}
                max={999}
                step={0.25}
                formatValue={formatDecimal}
                onFocus={selectAll}
                onChange={(kg) => void patchSet(id, index, i, { kg })}
              />
              <NumberInput
                label={`Satz ${i + 1} ${exercise.isTimed ? 'Sekunden' : 'Wiederholungen'}`}
                isLabelHidden
                size="lg"
                width="100%"
                value={s.reps}
                min={0}
                max={9999}
                onFocus={selectAll}
                isIntegerOnly
                onChange={(reps) => void patchSet(id, index, i, { reps })}
              />
              <IconButton
                label={`Satz ${i + 1} ${s.done ? 'wieder öffnen' : 'erledigt'}`}
                size="lg"
                variant={s.done ? 'primary' : 'secondary'}
                icon={<Check size={18} />}
                isDisabled={!s.done && s.reps < 1}
                onClick={() => void toggleSet(id, index, i, restSeconds)}
              />
            </div>
          ))}
        </div>
        <HStack gap={2}>
          <Button label="Satz" size="sm" icon={<Plus size={14} />} onClick={() => void addSet(id, index)} />
          <Button
            label="Satz entfernen"
            size="sm"
            variant="ghost"
            icon={<Minus size={14} />}
            isDisabled={sets.length < 2 || sets[sets.length - 1].done}
            onClick={() => void removeLastSet(id, index)}
          />
        </HStack>
      </VStack>
    </Card>
  );
}

export function ActiveWorkoutScreen() {
  const navigate = useNavigate();
  const workouts = useWorkouts();
  const settings = useFitnessSettings();
  const [isAdding, setAdding] = useState(false);
  const [finishingId, setFinishingId] = useState<string>();
  if (!workouts || !settings) return null;
  const active: Workout | undefined = workouts.find((w) => !w.finishedAt);
  if (!active) return <Navigate to={finishingId ? `/fitness/workouts/${finishingId}` : '/fitness'} replace />;

  const discard = async () => {
    if (!confirm('Dieses Training verwerfen? Eingetragene Sätze gehen verloren.')) return;
    await deleteWorkout(active.id);
  };
  const finish = async () => {
    const open = active.exercises.flatMap((e) => e.sets).filter((s) => !s.done).length;
    if (!active.exercises.some((e) => e.sets.some((s) => s.done))) return discard();
    if (open && !confirm(`${open} ${open === 1 ? 'Satz ist' : 'Sätze sind'} noch offen und werden nicht gespeichert. Training beenden?`)) return;
    // Once finished there is no active workout, and the redirect above opens the summary.
    setFinishingId(active.id);
    await completeWorkout(active.id);
  };

  return (
    <VStack gap={4}>
      <HStack gap={2} align="center">
        <IconButton label="Zurück" variant="ghost" icon={<ChevronLeft size={20} />} onClick={() => navigate('/fitness')} />
        <div className="card-title">
          <Heading level={1}>{active.name}</Heading>
        </div>
        <Elapsed since={active.startedAt} />
      </HStack>
      {active.restUntil && <RestTimer key={active.restUntil} id={active.id} until={active.restUntil} />}
      {active.exercises.map((e, i) => (
        <ExerciseCard
          key={`${e.exercise.id}-${i}`}
          id={active.id}
          entry={e}
          index={i}
          previous={formatSets(lastSets(workouts, e.exercise.id), e.exercise.isTimed)}
          restSeconds={settings.restSeconds}
        />
      ))}
      <Button label="Übung hinzufügen" icon={<Plus size={16} />} width="100%" onClick={() => setAdding(true)} />
      <Button label="Training beenden" variant="primary" width="100%" onClick={() => void finish()} />
      <Button label="Training verwerfen" variant="ghost" width="100%" onClick={() => void discard()} />

      {isAdding && (
        <Dialog isOpen onOpenChange={(open) => !open && setAdding(false)} variant="fullscreen">
          <DialogHeader title="Übung hinzufügen" onOpenChange={(open) => !open && setAdding(false)} />
          <div className="dialog-scroll">
            <ExercisePicker
              onPick={(e) => {
                void addToWorkout(active.id, e);
                setAdding(false);
              }}
            />
          </div>
        </Dialog>
      )}
    </VStack>
  );
}
