import { Flame } from 'lucide-react';

/** Lit once something was done today. `pops` when that happened just now. */
export function StreakFlame({ isLit, size, pops }: { isLit: boolean; size: number; pops?: boolean }) {
  return <Flame className={`streak-flame${pops ? ' done-pop' : ''}`} data-lit={isLit || undefined} size={size} aria-hidden />;
}
