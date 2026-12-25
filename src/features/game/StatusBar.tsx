import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useToast } from '@astryxdesign/core/Toast';
import { useFriendsSync } from '../friends/store';
import { AREAS } from './engine';
import { type GameState, useProgress } from './store';

const images = import.meta.glob<string>('../../assets/ranks/*.webp', { eager: true, query: '?url', import: 'default' });

export function RankBadge({ rank, size }: { rank: string; size: number }) {
  return <img className="rank-badge" src={images[`../../assets/ranks/${rank}.webp`]} width={size} height={size} alt={`Rang ${rank}`} />;
}

/** Toasts on beaten bosses and on level and rank changes, including drops caused by penalties. */
function useLevelToasts(p: GameState | undefined) {
  const toast = useToast();
  const prev = useRef<GameState | undefined>(undefined);
  useEffect(() => {
    if (!p) return;
    const before = prev.current;
    prev.current = p;
    if (!before) return; // first load: nothing changed, just the current state
    if (p.rank.rank !== before.rank.rank) {
      const up = p.rank.minLevel > before.rank.minLevel;
      toast({ body: up ? `Neuer Rang: ${p.rank.rank}` : `Rang verloren: jetzt ${p.rank.rank}`, type: up ? 'info' : 'error' });
    }
    if (p.overall.level !== before.overall.level) {
      const up = p.overall.level > before.overall.level;
      toast({ body: up ? `Level up! Jetzt Level ${p.overall.level}` : `Level verloren: jetzt Level ${p.overall.level}`, type: up ? 'info' : 'error' });
    }
    for (const list of ['dailyFights', 'fights'] as const) {
      const fight = p[list].at(-1);
      const last = before[list].at(-1);
      if (fight?.beatenOn && fight.from === last?.from && !last.beatenOn) {
        toast({ body: `${fight.boss.name} besiegt!${fight.drop ? ` Beute: ${fight.drop.name}` : ''}` });
      }
    }
    for (const a of AREAS) {
      if (p.areas[a.id].level > before.areas[a.id].level) {
        toast({ body: `${a.label} steigt auf Level ${p.areas[a.id].level}` });
      }
    }
  }, [p, toast]);
}

/** XP just earned, so every check-off anywhere gets a small answer in one place. */
function useXpGain(total: number | undefined) {
  const [state, setState] = useState<{ total?: number; gain: number; id: number }>({ gain: 0, id: 0 });
  if (total !== undefined && total !== state.total) {
    const gain = state.total === undefined ? 0 : total - state.total;
    setState({ total, gain, id: state.id + 1 });
  }
  return state;
}

/** Compact level display shown above every screen; opens the status screen. */
export function StatusBar() {
  const p = useProgress();
  const navigate = useNavigate();
  useLevelToasts(p);
  useFriendsSync(p);
  const { gain, id } = useXpGain(p?.totalXp);
  if (!p) return null;

  return (
    <ClickableCard label="Status öffnen" onClick={() => navigate('/status')} padding={2}>
      <HStack gap={3} align="center">
        <RankBadge rank={p.rank.rank} size={52} />
        <VStack gap={1} width="100%">
          <HStack justify="between">
            <Text weight="semibold" size="sm">Level {p.overall.level}</Text>
            {gain > 0 && <span key={id} className="xp-gain" aria-hidden>+{gain} XP</span>}
            <Text type="supporting" size="xsm" hasTabularNumbers>
              {p.overall.into} / {p.overall.needed} XP
            </Text>
          </HStack>
          <ProgressBar label={`Level ${p.overall.level}`} isLabelHidden value={p.overall.into} max={p.overall.needed} />
        </VStack>
      </HStack>
    </ClickableCard>
  );
}
