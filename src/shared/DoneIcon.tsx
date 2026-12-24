import { useState } from 'react';
import { Check, type LucideIcon } from 'lucide-react';

/** Check mark that pops when something gets done, never when a screen opens with it already done. */
export function DoneIcon({ isDone, size = 14, open: Open = Check }: { isDone: boolean; size?: number; open?: LucideIcon }) {
  const [was, setWas] = useState(isDone);
  const [pops, setPops] = useState(false);
  if (was !== isDone) {
    setWas(isDone);
    setPops(isDone);
  }
  const Icon = isDone ? Check : Open;
  return <Icon size={size} className={pops ? 'done-pop' : undefined} />;
}
