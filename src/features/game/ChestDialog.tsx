import { Button } from '@astryxdesign/core/Button';
import { Dialog } from '@astryxdesign/core/Dialog';
import { Heading } from '@astryxdesign/core/Heading';
import { VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import type { BossFight } from './boss';
import { Chest } from './Chest';
import { effectText, itemName, itemText, RARITY_LABEL, setOf } from './loot';
import { LootIcon } from './LootIcon';
import { equip, type GameState } from './store';

/** A chest opens and shows what is inside. `openChest` stores that; the caller does it. */
export function ChestDialog({ fight, state, onNext, onClose }: { fight: BossFight; state: GameState; onNext?: () => void; onClose: () => void }) {
  const { drop } = fight;
  if (!drop) return null;
  const own = state.owned.find((i) => i.id === drop.id);
  const set = setOf(drop);
  const inSet = state.owned.filter((i) => setOf(i) === set).length;
  const isWorn = state.equipped[drop.slot] === drop.id;
  return (
    <Dialog isOpen onOpenChange={onClose} aria-label="Truhe">
      <VStack gap={4} padding={4} align="center">
        <div className="chest-stage" data-rarity={drop.rarity}>
          <div className="chest-glow" />
          <Chest size={144} />
          <div className="chest-item" data-rarity={drop.rarity}><LootIcon item={drop} slot={drop.slot} size={96} /></div>
        </div>
        <VStack gap={4} align="center" width="100%" className="chest-result">
          <VStack gap={1} align="center">
            <Text type="supporting" size="sm">{RARITY_LABEL[drop.rarity]} · {own?.level ? 'Verstärkt' : 'Neu'}</Text>
            <Heading level={2}>{own ? itemName(own) : drop.name}</Heading>
            <Text type="supporting" size="sm" justify="center">{own ? itemText(own) : effectText(drop.effect)}</Text>
            <Text type="supporting" size="sm">Set {set.name}: {inSet} von 3 gesammelt</Text>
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
