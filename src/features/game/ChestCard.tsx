import { useState } from 'react';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useChange } from '../../shared/useChange';
import { type BossFight, fightKey } from './boss';
import { Chest } from './Chest';
import { ChestDialog } from './ChestDialog';
import { type GameState, openChest } from './store';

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
