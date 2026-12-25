import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Dialog } from '@astryxdesign/core/Dialog';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useChange } from '../../shared/useChange';
import { type BossFight, fightKey } from './boss';
import { effectText, itemName, itemText, RARITY_LABEL } from './loot';
import { LootIcon } from './LootIcon';
import { equip, type GameState, openChest } from './store';

function Chest({ size }: { size: number }) {
  return (
    <svg className="chest" width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect x="8" y="30" width="48" height="26" rx="3" fill="#8a5a2b" />
      <path d="M8 38h48M8 47h48" stroke="#6b4320" strokeWidth="1.5" />
      <path d="M14 30h5v26h-5zM45 30h5v26h-5z" fill="#e0b04a" />
      <g className="chest-lid">
        <path d="M8 31V24a14 14 0 0 1 14-14h20a14 14 0 0 1 14 14v7z" fill="#a56b33" />
        <path d="M14 31V13.500l5-3V31zM45 31V10.500l5 3V31z" fill="#e0b04a" />
        <rect x="8" y="28" width="48" height="3" fill="#e0b04a" />
        <rect x="27" y="25" width="10" height="12" rx="2" fill="#f3cf73" />
        <circle cx="32" cy="31" r="2" fill="#6b4320" />
      </g>
    </svg>
  );
}

/** Chests of beaten bosses wait here until they are tapped. */
export function ChestCard({ state }: { state: GameState }) {
  const { chests } = state;
  const { diffs } = useChange([chests.length]);
  // Kept apart from `chests`: a chest leaves that list the moment it is opened.
  const [opening, setOpening] = useState<BossFight>();
  const open = (fight: BossFight) => {
    setOpening(fight);
    void openChest(fight);
  };
  const next = chests.find((f) => !opening || fightKey(f) !== fightKey(opening));
  return (
    <>
      {chests.length > 0 && (
        <ClickableCard label="Truhe öffnen" padding={3} onClick={() => open(chests[0])}>
          <HStack gap={3} align="center">
            <div className={diffs[0] > 0 ? 'done-pop' : undefined}><Chest size={56} /></div>
            <VStack gap={0.5}>
              <Text weight="semibold">{chests.length === 1 ? 'Eine Truhe wartet' : `${chests.length} Truhen warten`}</Text>
              <Text type="supporting" size="sm">{chests[0].boss.name} besiegt. Tippe zum Öffnen.</Text>
            </VStack>
          </HStack>
        </ClickableCard>
      )}
      {opening && (
        <ChestDialog
          key={fightKey(opening)}
          fight={opening}
          state={state}
          onNext={next && (() => open(next))}
          onClose={() => setOpening(undefined)}
        />
      )}
    </>
  );
}

function ChestDialog({ fight, state, onNext, onClose }: { fight: BossFight; state: GameState; onNext?: () => void; onClose: () => void }) {
  const { drop } = fight;
  if (!drop) return null;
  const own = state.owned.find((i) => i.id === drop.id);
  const isWorn = state.equipped[drop.slot] === drop.id;
  return (
    <Dialog isOpen onOpenChange={onClose} aria-label="Truhe">
      <VStack gap={4} padding={4} align="center">
        <div className="chest-stage" data-rarity={drop.rarity}>
          <div className="chest-glow" />
          <Chest size={144} />
          <div className="chest-item loot-tile" data-rarity={drop.rarity}><LootIcon item={drop} slot={drop.slot} size={40} /></div>
        </div>
        <VStack gap={4} align="center" width="100%" className="chest-result">
          <VStack gap={1} align="center">
            <Text type="supporting" size="sm">{RARITY_LABEL[drop.rarity]} · {own?.level ? 'Verstärkt' : 'Neu'}</Text>
            <Heading level={2}>{own ? itemName(own) : drop.name}</Heading>
            <Text type="supporting" size="sm" justify="center">{own ? itemText(own) : effectText(drop.effect)}</Text>
          </VStack>
          <VStack gap={2} width="100%">
            {onNext && <Button label="Nächste Truhe" variant="primary" width="100%" onClick={onNext} />}
            {!isWorn && <Button label="Anlegen" variant={onNext ? 'secondary' : 'primary'} width="100%" onClick={() => void equip(state.equipDate, drop.slot, drop.id)} />}
            <Button label="Fertig" variant={isWorn && !onNext ? 'primary' : 'ghost'} width="100%" onClick={onClose} />
          </VStack>
        </VStack>
      </VStack>
    </Dialog>
  );
}
