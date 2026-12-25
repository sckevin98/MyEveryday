import { Button } from '@astryxdesign/core/Button';
import { Dialog } from '@astryxdesign/core/Dialog';
import { Heading } from '@astryxdesign/core/Heading';
import { VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { characterImage } from './characterImage';
import { RankBadge } from './RankBadge';

/** The one full-screen moment of the app. Opens only when a deed just passed the exam. */
export function RankUpDialog({ rank, onClose }: { rank: string; onClose: () => void }) {
  const src = characterImage(rank);
  return (
    <Dialog isOpen onOpenChange={onClose} variant="fullscreen" aria-label={`Neuer Rang ${rank}`}>
      {/* Kept in the upper part: toasts stack up from the bottom and must not cover the button. */}
      <VStack gap={6} align="center" paddingBlock={10}>
        <div className="rank-up">
          {src && <img className="rank-up-character" src={src} alt="" />}
          <div className="rank-up-badge"><RankBadge rank={rank} size={src ? 128 : 220} /></div>
        </div>
        <VStack gap={1} align="center">
          <Text type="supporting">Prüfung bestanden</Text>
          <Heading level={1}>Du bist jetzt Rang {rank}</Heading>
        </VStack>
        <Button label="Weiter" variant="primary" onClick={onClose} />
      </VStack>
    </Dialog>
  );
}
