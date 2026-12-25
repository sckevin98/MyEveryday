import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useToast } from '@astryxdesign/core/Toast';
import { useChange } from '../../shared/useChange';
import { useFriendsSync } from '../friends/store';
import { todayKey } from '../habits/lib';
import { fightKey } from './boss';
import { AREAS } from './engine';
import { RankBadge } from './RankBadge';
import { RankUpDialog } from './RankUpDialog';
import { type GameState, useProgress } from './store';
import { StreakFlame } from './StreakFlame';

/**
 * Toasts on beaten bosses and on level and rank changes, including drops caused by penalties.
 * A rank whose exam was passed just now goes to `onRankUp` instead.
 */
function useLevelToasts(p: GameState | undefined, onRankUp: (rank: string) => void) {
  const toast = useToast();
  // The start screen shows the chest itself.
  const isChestVisible = useLocation().pathname === '/today';
  const prev = useRef<GameState | undefined>(undefined);
  useEffect(() => {
    if (!p) return;
    const before = prev.current;
    prev.current = p;
    if (!before) return; // first load: nothing changed, just the current state
    if (p.rank.rank !== before.rank.rank) {
      const up = p.rank.minLevel > before.rank.minLevel;
      // Restoring a backup also raises the rank, but that is no moment to celebrate.
      if (up && p.exam.passedOn === todayKey()) {
        onRankUp(p.rank.rank);
        return; // this moment belongs to the rank, no toasts on top
      }
      toast({ body: up ? `Neuer Rang: ${p.rank.rank}` : `Rang verloren: jetzt ${p.rank.rank}`, type: up ? 'info' : 'error', isAutoHide: true });
    }
    if (p.overall.level !== before.overall.level) {
      const up = p.overall.level > before.overall.level;
      toast({ body: up ? `Level up! Jetzt Level ${p.overall.level}` : `Level verloren: jetzt Level ${p.overall.level}`, type: up ? 'info' : 'error', isAutoHide: true });
    }
    for (const list of ['dailyFights', 'fights'] as const) {
      const fight = p[list].at(-1);
      const last = before[list].at(-1);
      if (!isChestVisible && fight?.beatenOn && fight.from === last?.from && !last.beatenOn) {
        toast({ body: `${fight.boss.name} besiegt! Die Truhe wartet auf „Heute“.` });
      }
    }
    for (const a of AREAS) {
      if (p.areas[a.id].level > before.areas[a.id].level) {
        toast({ body: `${a.label} steigt auf Level ${p.areas[a.id].level}` });
      }
    }
  }, [p, toast, onRankUp, isChestVisible]);
}

/** Short buzz in the hand; iPhones do not support it. */
function useBuzz(isHit: boolean, isCritical: boolean, id: number) {
  useEffect(() => {
    if (isHit) navigator.vibrate?.(isCritical ? [25, 40, 60] : 15);
  }, [isHit, isCritical, id]);
}

/** Compact level display shown above every screen; opens the status screen. */
export function StatusBar() {
  const p = useProgress();
  const navigate = useNavigate();
  const [newRank, setNewRank] = useState<string>();
  useLevelToasts(p, setNewRank);
  useFriendsSync(p);
  const week = p?.fights.at(-1);
  const { diffs, id } = useChange(p && week && [p.totalXp, week.crits, p.streak.days], week && fightKey(week));
  const [gain = 0, crits = 0, streakGain = 0] = diffs;
  const isCritical = gain > 0 && crits > 0;
  useBuzz(gain > 0, isCritical, id);
  if (!p) return null;

  return (
    <>
      <ClickableCard label="Status öffnen" onClick={() => navigate('/status')} padding={2}>
        <HStack gap={3} align="center">
          <RankBadge rank={p.rank.rank} size={52} />
          <VStack gap={1} width="100%">
            <HStack justify="between">
              <HStack gap={2} align="center">
                <Text weight="semibold" size="sm">Level {p.overall.level}</Text>
                {p.streak.days > 0 && (
                  <HStack gap={0.5} align="center" role="img" aria-label={`Serie: ${p.streak.days}`}>
                    <StreakFlame key={streakGain > 0 ? id : 0} isLit={p.streak.isActiveToday} size={14} pops={streakGain > 0} />
                    <Text size="xsm" weight="semibold" hasTabularNumbers>{p.streak.days}</Text>
                  </HStack>
                )}
              </HStack>
              {gain > 0 && <span key={id} className="xp-gain" data-critical={isCritical || undefined} aria-hidden>{isCritical && 'Kritisch! '}+{gain} XP</span>}
              <Text type="supporting" size="xsm" hasTabularNumbers>
                {p.overall.into} / {p.overall.needed} XP
              </Text>
            </HStack>
            <ProgressBar label={`Level ${p.overall.level}`} isLabelHidden value={p.overall.into} max={p.overall.needed} />
          </VStack>
        </HStack>
      </ClickableCard>
      {newRank && <RankUpDialog rank={newRank} onClose={() => setNewRank(undefined)} />}
    </>
  );
}
