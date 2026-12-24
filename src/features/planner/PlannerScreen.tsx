import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Check, ChevronLeft, ChevronRight, Dumbbell, Play, Plus, Star } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { usePlans, startWorkout } from '../fitness/store';
import { type DateKey, keyToDate, todayKey, WEEKDAYS } from '../habits/lib';
import { useNow } from '../../shared/useNow';
import { EntryEditor } from './EntryEditor';
import { formatTime, layoutDay, type PlanEntry, shiftDay, visibleHours, weekOf } from './lib';
import { ReviewDialog } from './ReviewDialog';
import { moveToToday, type ResolvedEntry, toggleEntry, useEntries, useOverdue, usePlannerHours, useYesterdaysReview } from './store';

/** Keep in sync with --hour-height in index.css. */
const HOUR_HEIGHT = 64;

type Slot = PlanEntry | { date: DateKey; time?: number };

const formatDate = (date: DateKey, options: Intl.DateTimeFormatOptions) => keyToDate(date).toLocaleDateString('de-DE', options);

function EntryAction({ entry }: { entry: ResolvedEntry }) {
  const navigate = useNavigate();
  const plans = usePlans();
  const isTraining = entry.ref?.kind === 'plan';
  const plan = isTraining ? plans?.find((p) => p.id === entry.ref?.id) : undefined;
  if (isTraining && !entry.done) {
    if (!plan || entry.date !== todayKey()) return null;
    return (
      <IconButton
        label={`${entry.title} starten`}
        size="sm"
        variant="primary"
        icon={<Play size={14} />}
        // With a workout already running this just opens that one.
        onClick={async () => {
          await startWorkout(plan);
          navigate('/fitness/training');
        }}
      />
    );
  }
  return (
    <IconButton
      label={`${entry.title} ${entry.done ? 'wieder öffnen' : 'erledigt'}`}
      size="sm"
      variant={entry.done ? 'primary' : 'secondary'}
      icon={<Check size={14} />}
      isDisabled={isTraining || entry.date > todayKey()}
      onClick={() => void toggleEntry(entry)}
    />
  );
}

function EntryBlock({ entry, detail, style, onEdit }: { entry: ResolvedEntry; detail?: string; style?: React.CSSProperties; onEdit: () => void }) {
  return (
    <div className={`plan-entry${entry.done ? ' done' : ''}${entry.isImportant ? ' important' : ''}`} style={style}>
      <button type="button" className="plan-entry-title" aria-label={`${entry.title} bearbeiten`} onClick={onEdit}>
        <Text size="sm" weight="semibold" maxLines={1} hasStrikethrough={entry.done}>
          {entry.isImportant && <Star size={12} className="inline-icon" fill="currentColor" aria-label="Wichtig" />}
          {entry.ref?.kind === 'plan' && <Dumbbell size={12} className="inline-icon" aria-hidden />}
          {entry.icon && `${entry.icon} `}
          {entry.title}
        </Text>
        {detail && <Text type="supporting" size="xsm" maxLines={1}>{detail}</Text>}
      </button>
      <EntryAction entry={entry} />
    </div>
  );
}

function Timeline({ date, entries, onOpen }: { date: DateKey; entries: ResolvedEntry[]; onOpen: (slot: Slot) => void }) {
  const hours = usePlannerHours();
  const now = new Date(useNow(30_000));
  const [showsEarlier, setShowsEarlier] = useState(false);
  if (!hours) return null;

  const placed = layoutDay(entries);
  const range = visibleHours(hours.from, hours.to, placed);
  const isToday = date === todayKey();
  // Late in the day, skip the empty hours that are already over.
  const firstUseful = Math.min(now.getHours() - 1, range.to - 1, ...placed.map((p) => Math.floor(p.start / 60)));
  const from = isToday && !showsEarlier ? Math.max(range.from, firstUseful) : range.from;
  const top = (min: number) => ((min - from * 60) / 60) * HOUR_HEIGHT;
  const nowMin = now.getHours() * 60 + now.getMinutes();

  return (
    <Card padding={3}>
      {from > range.from && <Button label="Frühere Stunden zeigen" variant="ghost" size="sm" width="100%" onClick={() => setShowsEarlier(true)} />}
      <div className="timeline">
        {Array.from({ length: range.to - from }, (_, i) => from + i).map((h) => (
          <button key={h} type="button" className="timeline-hour" aria-label={`Eintrag um ${formatTime(h * 60)} Uhr`} onClick={() => onOpen({ date, time: h * 60 })}>
            {formatTime(h * 60)}
          </button>
        ))}
        <div className="timeline-entries">
          {placed.map(({ entry, start, end, col, cols }) => (
            <EntryBlock
              key={entry.id}
              entry={entry}
              detail={end - start >= 60 ? `${formatTime(start)} bis ${formatTime(end)}` : undefined}
              style={{
                position: 'absolute',
                top: top(start) + 1,
                height: Math.max(30, top(end) - top(start) - 2),
                left: `${(col / cols) * 100}%`,
                width: `calc(${100 / cols}% - 2px)`,
              }}
              onEdit={() => onOpen(entry)}
            />
          ))}
          {isToday && nowMin >= from * 60 && nowMin <= range.to * 60 && <div className="timeline-now" style={{ top: top(nowMin) }} />}
        </div>
      </div>
    </Card>
  );
}

function TodayCards() {
  const overdue = useOverdue();
  const review = useYesterdaysReview();
  const [isReviewing, setReviewing] = useState(false);
  if (!overdue || review === undefined) return null;
  return (
    <>
      {(!review || overdue.length > 0) && (
        <Card padding={3}>
          <VStack gap={2}>
            {!review && (
              <HStack justify="between" align="center" gap={2}>
                <Text>Rückblick auf gestern</Text>
                <Button label="Ausfüllen" size="sm" onClick={() => setReviewing(true)} />
              </HStack>
            )}
            {overdue.length > 0 && (
              <HStack justify="between" align="center" gap={2}>
                <Text>{overdue.length === 1 ? '1 Aufgabe ist' : `${overdue.length} Aufgaben sind`} noch offen</Text>
                <Button label="Auf heute" size="sm" onClick={() => void moveToToday(overdue)} />
              </HStack>
            )}
          </VStack>
        </Card>
      )}
      {isReviewing && <ReviewDialog existing={review} onClose={() => setReviewing(false)} />}
    </>
  );
}

function DayView({ date, entries, onDate, onOpen }: { date: DateKey; entries: ResolvedEntry[]; onDate: (d: DateKey) => void; onOpen: (slot: Slot) => void }) {
  const today = todayKey();
  const ofDay = entries.filter((e) => e.date === date);
  const untimed = ofDay.filter((e) => e.time === undefined);
  return (
    <VStack gap={3}>
      <div className="week-strip">
        {weekOf(date).map((d, i) => (
          <button
            key={d}
            type="button"
            className={d === today ? 'today' : undefined}
            aria-pressed={d === date}
            aria-label={formatDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}
            onClick={() => onDate(d)}
          >
            <span>{WEEKDAYS[i]}</span>
            <strong>{keyToDate(d).getDate()}</strong>
            <span className="dot" data-on={entries.some((e) => e.date === d) || undefined} />
          </button>
        ))}
      </div>
      {date === today && <TodayCards />}
      {untimed.length > 0 && (
        <Card padding={3}>
          <VStack gap={2}>
            <Text type="supporting" size="sm">Ohne Uhrzeit</Text>
            {untimed.map((e) => <EntryBlock key={e.id} entry={e} onEdit={() => onOpen(e)} />)}
          </VStack>
        </Card>
      )}
      <Timeline key={date} date={date} entries={ofDay} onOpen={onOpen} />
    </VStack>
  );
}

function WeekView({ date, entries, onDate }: { date: DateKey; entries: ResolvedEntry[]; onDate: (d: DateKey) => void }) {
  return (
    <VStack gap={2}>
      {weekOf(date).map((d) => {
        const ofDay = entries.filter((e) => e.date === d);
        const label = formatDate(d, { weekday: 'long', day: 'numeric', month: 'short' });
        return (
          <ClickableCard key={d} label={label} padding={3} onClick={() => onDate(d)}>
            <VStack gap={1}>
              <HStack justify="between" gap={2}>
                <Text weight="semibold" style={d === todayKey() ? { color: 'var(--color-accent)' } : undefined}>{label}</Text>
                {ofDay.length > 0 && <Text type="supporting" size="xsm">{ofDay.filter((e) => e.done).length}/{ofDay.length} erledigt</Text>}
              </HStack>
              {ofDay.length === 0 && <Text type="supporting" size="sm">Nichts geplant</Text>}
              {ofDay.map((e) => (
                <Text key={e.id} size="sm" maxLines={1} hasStrikethrough={e.done} color={e.done ? 'secondary' : 'primary'}>
                  {e.time !== undefined && `${formatTime(e.time)}  `}{e.isImportant && '! '}{e.title}
                </Text>
              ))}
            </VStack>
          </ClickableCard>
        );
      })}
    </VStack>
  );
}

export function PlannerScreen() {
  const today = todayKey();
  const [date, setDate] = useState(today);
  const [view, setView] = useState('day');
  const [slot, setSlot] = useState<Slot | null>(null);
  const week = weekOf(date);
  const entries = useEntries(week[0], week[6]);
  const step = view === 'day' ? 1 : 7;

  return (
    <VStack gap={4}>
      <HStack justify="between" align="center" gap={2}>
        <div className="card-title">
          <Text type="supporting">
            {view === 'day'
              ? formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })
              : `${formatDate(week[0], { day: 'numeric', month: 'short' })} bis ${formatDate(week[6], { day: 'numeric', month: 'short' })}`}
          </Text>
          <Heading level={1}>Planer</Heading>
        </div>
        {!(view === 'day' ? date === today : week.includes(today)) && <Button label="Heute" onClick={() => setDate(today)} />}
        <IconButton label={view === 'day' ? 'Tag zurück' : 'Woche zurück'} icon={<ChevronLeft size={18} />} onClick={() => setDate(shiftDay(date, -step))} />
        <IconButton label={view === 'day' ? 'Tag vor' : 'Woche vor'} icon={<ChevronRight size={18} />} onClick={() => setDate(shiftDay(date, step))} />
        <IconButton label="Neuer Eintrag" variant="primary" icon={<Plus size={18} />} onClick={() => setSlot({ date })} />
      </HStack>
      <SegmentedControl label="Ansicht" value={view} onChange={setView} layout="fill">
        <SegmentedControlItem value="day" label="Tag" />
        <SegmentedControlItem value="week" label="Woche" />
      </SegmentedControl>
      {entries && (view === 'day' ? (
        <DayView date={date} entries={entries} onDate={setDate} onOpen={setSlot} />
      ) : (
        <WeekView
          date={date}
          entries={entries}
          onDate={(d) => {
            setDate(d);
            setView('day');
          }}
        />
      ))}
      {slot && <EntryEditor initial={slot} onClose={() => setSlot(null)} />}
    </VStack>
  );
}
