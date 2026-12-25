import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Barcode, CalendarPlus, Dumbbell, ListChecks, type LucideIcon, Play, Plus, Scale, Utensils } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { DoneIcon } from '../../shared/DoneIcon';
import { nextPlans } from '../fitness/lib';
import { startWorkout, usePlans, useWorkouts } from '../fitness/store';
import { todayKey, weekdayIndex } from '../habits/lib';
import { checkIn, useHabits } from '../habits/store';
import { AddDialog } from '../nutrition/AddDialog';
import { slotAt } from '../nutrition/lib';
import { EntryEditor } from '../planner/EntryEditor';
import { WeightForm } from '../weight/WeightForm';

interface FormProps {
  onClose: () => void;
}

function QuickHabits({ onClose }: FormProps) {
  const habits = useHabits();
  const today = todayKey();
  const weekday = weekdayIndex(new Date());
  if (!habits) return null;
  // Due ones first; the others can still be done as an extra.
  const sorted = [...habits].sort((a, b) => Number(b.schedule.includes(weekday)) - Number(a.schedule.includes(weekday)));
  return (
    <Dialog isOpen onOpenChange={onClose}>
      <DialogHeader title="Habits heute" onOpenChange={onClose} />
      <VStack gap={2} padding={4}>
        {habits.length === 0 && <Text type="supporting">Du hast noch keine Habits angelegt.</Text>}
        {sorted.map((h) => {
          const count = h.entries[today] || 0;
          const isDone = count >= h.target;
          return (
            <Button
              key={h.id}
              label={`${h.name} ${isDone ? 'zurücksetzen' : 'abhaken'}`}
              width="100%"
              variant={isDone ? 'primary' : 'secondary'}
              icon={<DoneIcon isDone={isDone} />}
              onClick={() => void checkIn(h.id)}
            >
              {h.icon} {h.name}{h.target > 1 && ` ${count}/${h.target}`}
            </Button>
          );
        })}
      </VStack>
    </Dialog>
  );
}

function QuickTraining({ onClose }: FormProps) {
  const navigate = useNavigate();
  const plans = usePlans();
  const workouts = useWorkouts();
  if (!plans || !workouts) return null;
  const active = workouts.find((w) => !w.finishedAt);
  const open = async (start?: () => Promise<void>) => {
    await start?.();
    onClose();
    navigate('/fitness/training');
  };
  return (
    <Dialog isOpen onOpenChange={onClose}>
      <DialogHeader title="Training" onOpenChange={onClose} />
      <VStack gap={2} padding={4}>
        {active ? (
          <Button label={`${active.name} fortsetzen`} variant="primary" width="100%" onClick={() => void open()} />
        ) : (
          <>
            {nextPlans(plans, workouts).map((p) => (
              <Button key={p.id} label={`${p.name} starten`} icon={<Play size={16} />} width="100%" onClick={() => void open(() => startWorkout(p))} />
            ))}
            <Button label="Freies Training starten" variant={plans.length ? 'ghost' : 'primary'} width="100%" onClick={() => void open(() => startWorkout())} />
          </>
        )}
      </VStack>
    </Dialog>
  );
}

const QuickWeight = ({ onClose }: FormProps) => (
  <Dialog isOpen onOpenChange={onClose}>
    <DialogHeader title="Gewicht" onOpenChange={onClose} />
    <WeightForm onSaved={onClose} />
  </Dialog>
);

const QuickFood = ({ onClose, isScan }: FormProps & { isScan?: boolean }) => (
  <AddDialog date={todayKey()} slot={slotAt(new Date().getHours())} isQuick isScan={isScan} onClose={onClose} />
);

// Everything the plus button offers. A new area adds its form here; the id also works as `?add=<id>`.
const ACTIONS: { id: string; label: string; icon: LucideIcon; Form: (props: FormProps) => React.ReactNode }[] = [
  { id: 'food', label: 'Essen', icon: Utensils, Form: QuickFood },
  { id: 'scan', label: 'Barcode', icon: Barcode, Form: ({ onClose }) => <QuickFood onClose={onClose} isScan /> },
  { id: 'task', label: 'Termin', icon: CalendarPlus, Form: ({ onClose }) => <EntryEditor initial={{ date: todayKey() }} onClose={onClose} /> },
  { id: 'weight', label: 'Gewicht', icon: Scale, Form: QuickWeight },
  { id: 'habit', label: 'Habit', icon: ListChecks, Form: QuickHabits },
  { id: 'training', label: 'Training', icon: Dumbbell, Form: QuickTraining },
];

/** Plus button of the bottom bar: logs anything from any screen. */
export function QuickAdd() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const [picked, setPicked] = useState<string>();
  // The app icon's shortcut opens `?add=scan`.
  const requested = new URLSearchParams(search).get('add');
  const current = picked ?? requested;
  const Form = ACTIONS.find((a) => a.id === current)?.Form;

  const close = () => {
    setPicked(undefined);
    if (requested) navigate(pathname, { replace: true });
  };

  return (
    <>
      <button type="button" className="quick-add" aria-label="Eintragen" onClick={() => setPicked('menu')}>
        <Plus size={26} aria-hidden />
      </button>
      {picked === 'menu' && (
        <Dialog isOpen onOpenChange={close}>
          <DialogHeader title="Was möchtest du eintragen?" onOpenChange={close} />
          <div className="quick-menu">
            {ACTIONS.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" onClick={() => setPicked(id)}>
                <Icon size={24} aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {Form && <Form onClose={close} />}
    </>
  );
}
