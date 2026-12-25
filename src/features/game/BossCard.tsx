import { Ghost, Skull } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useChange } from '../../shared/useChange';
import { todayKey } from '../habits/lib';
import { BOSSES, type Boss, type BossFight, CRIT_FACTOR, DAILY_BOSSES, fightKey, hitsOn, trophies, WEAKNESS_FACTOR } from './boss';
import { daysLeft } from './daysLeft';
import { AREAS, type XpEvent } from './engine';
import { type OwnedItem, RARITY_LABEL } from './loot';

const images = import.meta.glob<string>('../../assets/bosses/*.webp', { eager: true, query: '?url', import: 'default' });

/** Falls back to an icon until the picture exists. */
function BossImage({ boss, isHidden }: { boss: Boss; isHidden?: boolean }) {
  const Icon = DAILY_BOSSES.includes(boss) ? Ghost : Skull;
  const src = images[`../../assets/bosses/${boss.id}.webp`];
  return (
    <div className="boss-image" data-hidden={isHidden || undefined}>
      {src ? <img src={src} alt="" /> : <Icon size={32} aria-hidden />}
    </div>
  );
}

const areaLabel = (boss: Boss) => AREAS.find((a) => a.id === boss.weakness)?.label;

/** A boss with its HP, for the day or the week. Hits landed while it is on screen fly out of it. */
export function BossStatus({ fight, isChestClosed }: { fight: BossFight; isChestClosed: boolean }) {
  const { boss, hp, maxHp, beatenOn, drop } = fight;
  const isDaily = fight.from === fight.to;
  const { diffs, id } = useChange([hp, fight.crits], fightKey(fight));
  const damage = -(diffs[0] ?? 0);
  const isCritical = diffs[1] > 0;
  const loot = isChestClosed ? 'Deine Truhe wartet auf „Heute“.' : `Beute: ${drop?.name}.`;
  return (
    // Two equal animations take turns, so a second hit plays again without rebuilding the bar.
    <HStack gap={3} align="center" className={damage > 0 ? `boss-hit-${id % 2}` : undefined}>
      <div className="boss-stage">
        <BossImage boss={boss} />
        {damage > 0 && (
          <span key={id} className="boss-damage" data-critical={isCritical || undefined} aria-hidden>
            {isCritical && <small>Kritisch!</small>}-{damage}
          </span>
        )}
      </div>
      <VStack gap={1} width="100%">
        <HStack justify="between" align="center" gap={2}>
          <Text weight="semibold">{boss.name}</Text>
          <Text type="supporting" size="xsm">{beatenOn ? 'Besiegt' : isDaily ? 'Nur heute' : daysLeft(fight.to)}</Text>
        </HStack>
        <ProgressBar label={`${boss.name}, Lebenspunkte`} isLabelHidden value={hp} max={maxHp} variant="error" />
        <Text type="supporting" size="xsm">
          {beatenOn ? `${loot} Der nächste kommt ${isDaily ? 'morgen' : 'am Montag'}.` : `${hp} / ${maxHp} HP · Schwäche: ${areaLabel(boss)}`}
        </Text>
      </VStack>
    </HStack>
  );
}

export function DailyBossCard({ fight, isChestClosed }: { fight: BossFight; isChestClosed: boolean }) {
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <Heading level={2}>Tagesboss</Heading>
        <BossStatus fight={fight} isChestClosed={isChestClosed} />
        {!fight.beatenOn && <Text type="supporting" size="xsm">Lässt eine Truhe mit einem zufälligen Teil fallen, meist gewöhnlich, manchmal selten.</Text>}
      </VStack>
    </Card>
  );
}

export function BossCard({ fight, events, gear, isChestClosed }: { fight: BossFight; events: XpEvent[]; gear: OwnedItem[]; isChestClosed: boolean }) {
  const hits = hitsOn(events, fight.boss, todayKey(), gear);
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <Heading level={2}>Wochenboss</Heading>
        <BossStatus fight={fight} isChestClosed={isChestClosed} />
        {!fight.beatenOn && (
          <>
            {hits.length > 0 && (
              <VStack gap={1}>
                <Text type="supporting" size="sm">Deine Treffer heute</Text>
                {hits.slice(0, 5).map((h) => (
                  <HStack key={h.label} justify="between" gap={2}>
                    <Text size="sm" maxLines={1}>{h.label}</Text>
                    <Text size="sm" hasTabularNumbers>{h.damage}</Text>
                  </HStack>
                ))}
              </VStack>
            )}
            <Text type="supporting" size="xsm">
              Beute: {fight.drop?.name} ({RARITY_LABEL.epic}). Jeder XP-Punkt trifft ihn, {areaLabel(fight.boss)} zählt {WEAKNESS_FACTOR}-fach. Etwa jeder zehnte Treffer ist kritisch und macht {CRIT_FACTOR}-fachen Schaden. Verpasste Habits heilen ihn. Entkommt er, kostet dich das nichts.
            </Text>
          </>
        )}
      </VStack>
    </Card>
  );
}

export function TrophyCard({ fights }: { fights: BossFight[] }) {
  const won = trophies(fights);
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack justify="between" align="center" gap={2}>
          <Text weight="semibold">Trophäen</Text>
          <Text type="supporting" size="sm">{won.size} von {BOSSES.length}</Text>
        </HStack>
        <div className="trophy-grid">
          {BOSSES.map((b) => {
            const count = won.get(b.id) ?? 0;
            return (
              <VStack key={b.id} gap={1} align="center">
                <BossImage boss={b} isHidden={!count} />
                <Text type="supporting" size="xsm" justify="center">{count ? `${b.name}${count > 1 ? ` x${count}` : ''}` : '???'}</Text>
              </VStack>
            );
          })}
        </div>
      </VStack>
    </Card>
  );
}
