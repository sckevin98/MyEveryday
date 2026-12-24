import { useNavigate } from 'react-router';
import { Dumbbell, Play, Star } from 'lucide-react';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Text } from '@astryxdesign/core/Text';
import { DoneIcon } from '../../shared/DoneIcon';
import { startWorkout, usePlans } from '../fitness/store';
import { todayKey } from '../habits/lib';
import { type ResolvedEntry, toggleEntry } from './store';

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
      icon={<DoneIcon isDone={entry.done} />}
      isDisabled={isTraining || entry.date > todayKey()}
      onClick={() => void toggleEntry(entry)}
    />
  );
}

export function EntryBlock({ entry, detail, style, onEdit }: { entry: ResolvedEntry; detail?: string; style?: React.CSSProperties; onEdit: () => void }) {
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
