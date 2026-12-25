import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useToast } from '@astryxdesign/core/Toast';
import { useChange } from '../../shared/useChange';
import { useFriendsSync } from '../friends/store';
import { todayKey } from '../habits/lib';
import { type BossFight, fightKey } from './boss';
import { ChestDialog } from './ChestDialog';
import { AREAS } from './engine';
import { KillScene } from './KillScene';
import { RankBadge } from './RankBadge';
import { RankUpDialog } from './RankUpDialog';
import { type GameState, openChest, useProgress } from './store';
import { StreakFlame } from './StreakFlame';

interface Win {
  fight: BossFight;
  /** What else the final deed brought, e.g. a new level. */
  news: string[];
}

/**
 * Toasts on level and rank changes, including drops caused by penalties. The two big moments get their
 * own scene instead: a beaten boss goes to `onWin`, a rank whose exam was passed just now to `onRankUp`.
 */
function useLevelToasts(p: GameState | undefined, onRankUp: (rank: string) => void, onWin: (win: Win) => void) {
  const toast = useToast();
  /** Unchecking and checking again wins the same fight twice, but shows it only once. */
  const shown = useRef(new Set<string>());
  const prev = useRef<GameState | undefined>(undefined);
  useEffect(() => {
    if (!p) return;
    const before = prev.current;
    prev.current = p;
    if (!before) return; // first load: nothing changed, just the current state
    const news: { body: string; type?: 'info' | 'error' }[] = [];
    const isNewRank = p.rank.rank !== before.rank.rank;
    const isRankUp = p.rank.minLevel > before.rank.minLevel;
    // Restoring a backup also raises the rank, but that is no moment to celebrate.
    const isPassed = isNewRank && isRankUp && p.exam.passedOn === todayKey();
    if (isPassed) onRankUp(p.rank.rank);
    else if (isNewRank) news.push(isRankUp ? { body: `Neuer Rang: ${p.rank.rank}` } : { body: `Rang verloren: jetzt ${p.rank.rank}`, type: 'error' });
    if (p.overall.level !== before.overall.level) {
      const { level } = p.overall;
      news.push(level > before.overall.level ? { body: `Level up! Jetzt Level ${level}` } : { body: `Level verloren: jetzt Level ${level}`, type: 'error' });
    }
    for (const a of AREAS) {
      if (p.areas[a.id].level > before.areas[a.id].level) news.push({ body: `${a.label} steigt auf Level ${p.areas[a.id].level}` });
    }
    // One deed can beat both bosses: the weekly one is the bigger moment, the other chest waits on the start screen.
    const fight = (['fights', 'dailyFights'] as const).map((list) => {
      const now = p[list].at(-1);
      const last = before[list].at(-1);
      const isWin = now?.beatenOn && now.from === last?.from && !last.beatenOn;
      return isWin && p.chests.includes(now) && !shown.current.has(fightKey(now)) ? now : undefined;
    }).find(Boolean);
    if (fight) {
      shown.current.add(fightKey(fight));
      onWin({ fight, news: news.map((n) => n.body) });
    } else if (!isPassed) {
      // Toasts would cover the buttons of the big moments.
      for (const n of news) toast({ ...n, isAutoHide: true });
    }
  }, [p, toast, onRankUp, onWin]);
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
  const [won, setWon] = useState<Win>();
  const [opening, setOpening] = useState<BossFight>();
  useLevelToasts(p, setNewRank, setWon);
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
      {won && (
        <KillScene
          key={fightKey(won.fight)}
          fight={won.fight}
          news={won.news}
          rank={p.rank.rank}
          onOpenChest={() => {
            void openChest(won.fight);
            setOpening(won.fight);
            setWon(undefined);
          }}
          onClose={() => setWon(undefined)}
        />
      )}
      {opening && <ChestDialog key={fightKey(opening)} fight={opening} state={p} onClose={() => setOpening(undefined)} />}
      {newRank && !won && !opening && <RankUpDialog rank={newRank} onClose={() => setNewRank(undefined)} />}
    </>
  );
}
