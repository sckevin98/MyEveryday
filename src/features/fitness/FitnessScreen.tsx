import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Pencil, Play, Plus } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { XP } from '../game/engine';
import { useHabits } from '../habits/store';
import { ExerciseIcon } from './ExerciseIcon';
import { ExercisePicker } from './ExercisePicker';
import { countSets, findRecords, formatClock, formatDay, type Plan, type Workout, workoutSummary } from './lib';
import { PlanEditor } from './PlanEditor';
import { setLinkedHabit, setRestSeconds, startWorkout, useExercises, useFitnessSettings, usePlans, useWorkouts } from './store';

function PlanCard({ plan, isBlocked, onStart, onEdit }: { plan: Plan; isBlocked: boolean; onStart: () => void; onEdit: () => void }) {
  const byId = new Map(useExercises()?.map((e) => [e.id, e]));
  const exercises = plan.items.flatMap((i) => byId.get(i.exerciseId) ?? []);
  return (
    <Card padding={3}>
      <VStack gap={3}>
        <HStack gap={2} align="center">
          <div className="card-title">
            <Text weight="semibold" maxLines={1}>{plan.name}</Text>
            <Text type="supporting" size="xsm">
              {exercises.length} {exercises.length === 1 ? 'Übung' : 'Übungen'} · {countSets(plan.items.reduce((n, i) => n + i.sets, 0))}
            </Text>
          </div>
          <IconButton label={`${plan.name} bearbeiten`} variant="ghost" icon={<Pencil size={16} />} onClick={onEdit} />
          <Button label="Start" variant="primary" icon={<Play size={14} />} isDisabled={isBlocked || !exercises.length} onClick={onStart} />
        </HStack>
        <HStack gap={1} wrap="wrap">
          {exercises.map((e) => <ExerciseIcon key={e.id} exercise={e} size={36} />)}
        </HStack>
      </VStack>
    </Card>
  );
}

function Settings() {
  const settings = useFitnessSettings();
  const habits = useHabits();
  if (!settings || !habits) return null;
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <Text weight="semibold">Pause zwischen den Sätzen</Text>
        <SegmentedControl label="Pause zwischen den Sätzen" value={String(settings.restSeconds)} onChange={(v) => void setRestSeconds(Number(v))} layout="fill" size="sm">
          {[60, 90, 120, 180].map((s) => <SegmentedControlItem key={s} value={String(s)} label={formatClock(s * 1000)} />)}
        </SegmentedControl>
        {habits.length > 0 && (
          <Selector
            label="Habit nach dem Training abhaken"
            description={`An Trainingstagen gibt es dafür die ${XP.trainingDay} Trainings-XP statt der Habit-XP.`}
            options={[{ value: 'none', label: 'Keins' }, ...habits.map((h) => ({ value: h.id, label: `${h.icon} ${h.name}` }))]}
            value={habits.some((h) => h.id === settings.habitId) ? settings.habitId : 'none'}
            onChange={(v) => void setLinkedHabit(v === 'none' ? '' : v)}
          />
        )}
      </VStack>
    </Card>
  );
}

function TrainingView({ workouts }: { workouts: Workout[] }) {
  const navigate = useNavigate();
  const plans = usePlans();
  const [editing, setEditing] = useState<Plan | 'new' | null>(null);
  const active = workouts.find((w) => !w.finishedAt);
  const start = async (plan?: Plan) => {
    await startWorkout(plan);
    navigate('/fitness/training');
  };
  if (!plans) return null;

  return (
    <VStack gap={4}>
      {active && (
        <Card padding={4}>
          <HStack justify="between" align="center" gap={3}>
            <div className="card-title">
              <Text type="supporting" size="xsm">Training läuft</Text>
              <Text weight="semibold" maxLines={1}>{active.name}</Text>
            </div>
            <Button label="Weiter" variant="primary" onClick={() => navigate('/fitness/training')} />
          </HStack>
        </Card>
      )}
      {plans.length === 0 ? (
        <EmptyState
          title="Stell dir deinen ersten Plan zusammen"
          description="Übungen antippen, Sätze festlegen, loslegen."
          actions={<Button label="Neuer Plan" variant="primary" onClick={() => setEditing('new')} />}
        />
      ) : (
        <>
          {plans.map((p) => (
            <PlanCard key={p.id} plan={p} isBlocked={!!active} onStart={() => void start(p)} onEdit={() => setEditing(p)} />
          ))}
          <Button label="Neuer Plan" icon={<Plus size={16} />} width="100%" onClick={() => setEditing('new')} />
        </>
      )}
      {!active && <Button label="Freies Training starten" width="100%" onClick={() => void start()} />}
      <Settings />
      {editing && <PlanEditor existing={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </VStack>
  );
}

function HistoryView({ workouts }: { workouts: Workout[] }) {
  const navigate = useNavigate();
  const finished = workouts.filter((w) => w.finishedAt);
  const records = findRecords(workouts);
  if (!finished.length) return <EmptyState title="Noch keine Trainings" description="Beendete Trainings erscheinen hier." />;
  return (
    <VStack gap={2}>
      {finished.map((w) => {
        const count = records.filter((r) => r.workoutId === w.id).length;
        return (
          <ClickableCard key={w.id} label={`${w.name}, ${formatDay(w.date)}`} padding={3} onClick={() => navigate(`/fitness/workouts/${w.id}`)}>
            <VStack gap={0.5}>
              <HStack justify="between" gap={2}>
                <Text weight="semibold" maxLines={1}>{w.name}</Text>
                <Text type="supporting" size="xsm">{formatDay(w.date)}</Text>
              </HStack>
              <Text type="supporting" size="xsm">
                {workoutSummary(w)}{count > 0 && ` · ${count} ${count === 1 ? 'Rekord' : 'Rekorde'}`}
              </Text>
            </VStack>
          </ClickableCard>
        );
      })}
    </VStack>
  );
}

export function FitnessScreen() {
  const navigate = useNavigate();
  const workouts = useWorkouts();
  const [view, setView] = useState('training');
  return (
    <VStack gap={4}>
      <Heading level={1}>Fitness</Heading>
      <SegmentedControl label="Ansicht" value={view} onChange={setView} layout="fill">
        <SegmentedControlItem value="training" label="Training" />
        <SegmentedControlItem value="history" label="Verlauf" />
        <SegmentedControlItem value="exercises" label="Übungen" />
      </SegmentedControl>
      {workouts && view === 'training' && <TrainingView workouts={workouts} />}
      {workouts && view === 'history' && <HistoryView workouts={workouts} />}
      {view === 'exercises' && <ExercisePicker onPick={(e) => navigate(`/fitness/exercises/${e.id}`)} />}
    </VStack>
  );
}
