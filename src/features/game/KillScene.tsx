import { type CSSProperties, useEffect, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog } from '@astryxdesign/core/Dialog';
import { Heading } from '@astryxdesign/core/Heading';
import { VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import type { BossFight } from './boss';
import { bossImage } from './bossImage';
import { attackImage, characterImage } from './characterImage';
import { Chest } from './Chest';

const SPARKS = 18;
/** Share of the scene at which the blow lands; the keyframes in index.css use the same one. */
const IMPACT = 0.6;

interface Props {
  fight: BossFight;
  rank: string;
  /** Shown below the name, because toasts would cover the buttons. */
  news: string[];
  onOpenChest: () => void;
  onClose: () => void;
}

/** The final blow: boss, cut-in of the character, slash, and the chest that is left. A tap skips to the end. */
export function KillScene({ fight, rank, news, onOpenChest, onClose }: Props) {
  const [isSkipped, setSkipped] = useState(false);
  const isDaily = fight.from === fight.to;
  const duration = isDaily ? 1800 : 2800;
  const boss = bossImage(fight.boss.id);
  const attack = attackImage(rank);
  useEffect(() => {
    if (isSkipped) return;
    const timer = setTimeout(() => navigator.vibrate?.(isDaily ? 70 : [40, 30, 160]), duration * IMPACT);
    return () => clearTimeout(timer);
  }, [isSkipped, isDaily, duration]);
  return (
    <Dialog isOpen onOpenChange={onClose} variant="fullscreen" padding={0} aria-label={`${fight.boss.name} besiegt`}>
      <div
        className="kill"
        data-skipped={isSkipped || undefined}
        data-fist={rank === 'E' || undefined}
        style={{ '--kill': `${duration}ms` } as CSSProperties}
        onClick={() => setSkipped(true)}
      >
        <div className="kill-stage" aria-hidden>
          <div className="kill-boss">
            <img className="kill-half" src={boss} alt="" />
            <img className="kill-half" src={boss} alt="" />
          </div>
          <div className="kill-slash" />
          <div className="kill-ring" />
          {Array.from({ length: SPARKS }, (_, i) => (
            <span key={i} className="kill-spark" style={{ '--angle': `${(i * 360) / SPARKS + (i % 3) * 9}deg`, '--way': `${120 + (i % 4) * 45}px` } as CSSProperties} />
          ))}
        </div>
        <div className="kill-cut" aria-hidden>
          <img src={attack ?? characterImage(rank)} data-standing={!attack || undefined} alt="" />
        </div>
        <div className="kill-flash" aria-hidden />
        <VStack gap={4} align="center" className="kill-end">
          <VStack gap={1} align="center">
            <Text type="supporting">{isDaily ? 'Tagesboss' : 'Wochenboss'} besiegt</Text>
            <Heading level={1}>{fight.boss.name}</Heading>
            {news.map((n) => <Text key={n} size="sm" color="accent">{n}</Text>)}
          </VStack>
          <div className="kill-chest"><Chest size={96} /></div>
          <Button label="Truhe öffnen" variant="primary" onClick={onOpenChest} />
          <Button label="Später" variant="ghost" onClick={onClose} />
        </VStack>
      </div>
    </Dialog>
  );
}
