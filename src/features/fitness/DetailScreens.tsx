import { useNavigate, useParams } from 'react-router';
import { ChevronLeft, Trash2, Trophy } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useUndo } from '../../shared/undo';
import { ExerciseIcon, muscleOf } from './ExerciseIcon';
import { bestEver, findRecords, formatDay, formatKg, formatSet, formatSets, oneRepMax, workoutSummary } from './lib';
import { deleteExercise, deleteWorkout, useExercises, useWorkouts } from './store';

function TopBar({ onDelete, deleteLabel }: { onDelete?: () => void; deleteLabel?: string }) {
  const navigate = useNavigate();
  return (
    <HStack justify="between">
      <IconButton label="Zurück" variant="ghost" icon={<ChevronLeft size={20} />} onClick={() => navigate('/fitness')} />
      {onDelete && <IconButton label={deleteLabel ?? 'Löschen'} variant="ghost" icon={<Trash2 size={18} />} onClick={onDelete} />}
    </HStack>
  );
}

function RecordNote({ children }: { children: React.ReactNode }) {
  return (
    <HStack gap={1} align="center">
      <Trophy size={14} aria-hidden />
      <Text size="sm" weight="semibold">{children}</Text>
    </HStack>
  );
}

function NotFound({ title }: { title: string }) {
  const navigate = useNavigate();
  return <EmptyState title={title} actions={<Button label="Zurück" onClick={() => navigate('/fitness')} />} />;
}

export function WorkoutDetailScreen() {
  const { id } = useParams();
  const showUndo = useUndo();
  const navigate = useNavigate();
  const workouts = useWorkouts();
  if (!workouts) return null;
  const w = workouts.find((x) => x.id === id && x.finishedAt);
  if (!w) return <NotFound title="Training nicht gefunden" />;
  const records = findRecords(workouts).filter((r) => r.workoutId === w.id);

  return (
    <VStack gap={4}>
      <TopBar
        deleteLabel="Training löschen"
        onDelete={async () => {
          if (!confirm('Dieses Training löschen? Die XP dafür gehen verloren.')) return;
          navigate('/fitness');
          showUndo('Training gelöscht', await deleteWorkout(w.id));
        }}
      />
      <VStack gap={0.5}>
        <Text type="supporting">{formatDay(w.date)}</Text>
        <Heading level={1}>{w.name}</Heading>
        <Text type="supporting">{workoutSummary(w)}</Text>
      </VStack>
      {w.exercises.map(({ exercise, sets }, i) => {
        const record = records.find((r) => r.exercise.id === exercise.id);
        return (
          <Card key={i} padding={3}>
            <HStack gap={3} align="center">
              <ExerciseIcon exercise={exercise} size={44} />
              <div className="card-title">
                <Text weight="semibold">{exercise.name}</Text>
                <Text type="supporting" size="sm">{formatSets(sets, exercise.isTimed)}</Text>
                {record && <RecordNote>Neuer Rekord: {formatSet(record.set, exercise.isTimed)}</RecordNote>}
              </div>
            </HStack>
          </Card>
        );
      })}
    </VStack>
  );
}

export function ExerciseDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const workouts = useWorkouts();
  const exercises = useExercises();
  if (!workouts || !exercises) return null;
  const exercise = exercises.find((e) => e.id === id);
  if (!exercise) return <NotFound title="Übung nicht gefunden" />;

  const best = bestEver(workouts, exercise.id);
  const recordIds = new Set(findRecords(workouts).filter((r) => r.exercise.id === exercise.id).map((r) => r.workoutId));
  const sessions = workouts
    .filter((w) => w.finishedAt)
    .map((w) => ({ w, sets: w.exercises.filter((e) => e.exercise.id === exercise.id).flatMap((e) => e.sets) }))
    .filter((s) => s.sets.length);
  const isCustom = exercise.movement === 'custom';

  return (
    <VStack gap={4}>
      <TopBar
        deleteLabel="Übung löschen"
        onDelete={isCustom ? async () => {
          if (!confirm('Diese Übung löschen? Sie verschwindet aus deinen Plänen, eingetragene Trainings bleiben erhalten.')) return;
          navigate('/fitness');
          await deleteExercise(exercise.id);
        } : undefined}
      />
      <HStack gap={3} align="center">
        <ExerciseIcon exercise={exercise} size={64} />
        <VStack gap={0.5}>
          <Heading level={1}>{exercise.name}</Heading>
          <Text type="supporting">{muscleOf(exercise).label}</Text>
        </VStack>
      </HStack>
      {best ? (
        <Card padding={4}>
          <VStack gap={0.5}>
            <Text type="supporting" size="xsm">Bester Satz</Text>
            <Heading level={2}>{formatSet(best, exercise.isTimed)}</Heading>
            {best.kg > 0 && !exercise.isTimed && (
              <Text type="supporting" size="xsm">Geschätztes Maximum für 1 Wdh.: {formatKg(Math.round(oneRepMax(best)))}</Text>
            )}
          </VStack>
        </Card>
      ) : (
        <Text type="supporting">Noch nicht trainiert.</Text>
      )}
      {sessions.length > 0 && (
        <Card padding={4}>
          <VStack gap={3}>
            <Text weight="semibold">Verlauf</Text>
            {sessions.map(({ w, sets }) => (
              <VStack key={w.id} gap={0.5}>
                <Text type="supporting" size="xsm">{formatDay(w.date)}</Text>
                <Text size="sm">{formatSets(sets, exercise.isTimed)}</Text>
                {recordIds.has(w.id) && <RecordNote>Rekord</RecordNote>}
              </VStack>
            ))}
          </VStack>
        </Card>
      )}
    </VStack>
  );
}
