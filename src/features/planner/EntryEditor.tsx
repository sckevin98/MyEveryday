import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { DateInput } from '@astryxdesign/core/DateInput';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Switch } from '@astryxdesign/core/Switch';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TimeInput } from '@astryxdesign/core/TimeInput';
import { useUndo } from '../../shared/undo';
import { newId } from '../fitness/lib';
import { usePlans } from '../fitness/store';
import { useHabits } from '../habits/store';
import { DURATIONS, formatDuration, formatTime, parseTime, type PlanEntry, shiftDay } from './lib';
import { deleteEntry, saveEntry } from './store';

type Kind = 'task' | 'habit' | 'plan';
type ISODate = NonNullable<React.ComponentProps<typeof DateInput>['value']>;
type ISOTime = NonNullable<React.ComponentProps<typeof TimeInput>['value']>;

interface Props {
  /** An existing entry, or just the slot for a new one. */
  initial: PlanEntry | { date: string; time?: number };
  onClose: () => void;
}

export function EntryEditor({ initial, onClose }: Props) {
  const existing = 'id' in initial ? initial : undefined;
  const showUndo = useUndo();
  const habits = useHabits();
  const plans = usePlans();
  const [kind, setKind] = useState<Kind>(existing?.ref?.kind ?? 'task');
  const [refId, setRefId] = useState(existing?.ref?.id);
  const [title, setTitle] = useState(existing?.ref ? '' : (existing?.title ?? ''));
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const [duration, setDuration] = useState(existing?.duration ?? 60);
  const [isImportant, setImportant] = useState(existing?.isImportant ?? false);
  if (!habits || !plans) return null;

  const sources = kind === 'habit' ? habits.map((h) => ({ value: h.id, label: `${h.icon} ${h.name}`, name: h.name }))
    : plans.map((p) => ({ value: p.id, label: p.name, name: p.name }));
  const source = sources.find((s) => s.value === refId);
  const name = kind === 'task' ? title.trim() : source?.name;

  const save = async (onDate = date) => {
    if (!name) return;
    await saveEntry({
      id: existing?.id ?? newId('e'),
      date: onDate,
      title: name,
      ...(time !== undefined && { time }),
      duration,
      isImportant,
      done: kind === 'task' && !existing?.ref && (existing?.done ?? false),
      ...(kind !== 'task' && source && { ref: { kind, id: source.value } }),
    });
    onClose();
  };

  return (
    <Dialog isOpen onOpenChange={(open) => !open && onClose()} variant="fullscreen" purpose="form">
      <DialogHeader title={existing ? 'Eintrag bearbeiten' : 'Neuer Eintrag'} onOpenChange={(open) => !open && onClose()} />
      <div className="dialog-scroll">
        <VStack gap={4}>
          <SegmentedControl label="Art" value={kind} onChange={(v) => setKind(v as Kind)} layout="fill">
            <SegmentedControlItem value="task" label="Aufgabe" />
            <SegmentedControlItem value="habit" label="Habit" isDisabled={!habits.length} />
            <SegmentedControlItem value="plan" label="Training" isDisabled={!plans.length} />
          </SegmentedControl>
          {kind === 'task' ? (
            <TextInput label="Was steht an?" value={title} onChange={setTitle} onEnter={() => void save()} hasAutoFocus={!existing} />
          ) : (
            <Selector
              label={kind === 'habit' ? 'Welches Habit?' : 'Welcher Trainingsplan?'}
              placeholder="Auswählen"
              options={sources.map(({ value, label }) => ({ value, label }))}
              value={source?.value}
              onChange={setRefId}
            />
          )}
          <DateInput label="Tag" value={date as ISODate} onChange={(d) => d && setDate(d)} width="100%" />
          <HStack gap={3} align="end">
            <TimeInput
              label="Uhrzeit"
              isOptional
              hasClear
              hourFormat="24h"
              width="100%"
              value={time === undefined ? undefined : (formatTime(time) as ISOTime)}
              onChange={(t) => setTime(parseTime(t))}
            />
            <Selector
              label="Dauer"
              width="100%"
              isDisabled={time === undefined}
              options={DURATIONS.map((d) => ({ value: String(d), label: formatDuration(d) }))}
              value={String(duration)}
              onChange={(v) => setDuration(Number(v))}
            />
          </HStack>
          <Switch label="Wichtig" value={isImportant} onChange={setImportant} labelSpacing="spread" labelPosition="start" width="100%" />
          {existing && <Button label="Auf den nächsten Tag verschieben" isDisabled={!name} width="100%" onClick={() => void save(shiftDay(date, 1))} />}
        </VStack>
      </div>
      <div className="dialog-footer">
        {existing ? (
          <Button
            label="Löschen"
            variant="destructive"
            clickAction={async () => {
              showUndo(`„${name ?? existing.title}“ gelöscht`, await deleteEntry(existing.id));
              onClose();
            }}
          />
        ) : <span />}
        <Button label="Speichern" variant="primary" isDisabled={!name} onClick={() => void save()} />
      </div>
    </Dialog>
  );
}
