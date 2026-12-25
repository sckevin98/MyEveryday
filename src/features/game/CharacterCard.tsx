import { useState } from 'react';
import { ChevronRight, UserRound } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Heading } from '@astryxdesign/core/Heading';
import { List, ListItem } from '@astryxdesign/core/List';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { characterImage } from './characterImage';
import { type Equipped, itemName, itemText, type OwnedItem, PAIR_PERCENT, RARITY_LABEL, setOf, type Slot, SLOTS, wornItems, wornSet } from './loot';
import { LootIcon } from './LootIcon';

const imageStyle: React.CSSProperties = {
  flexShrink: 0,
  width: 'calc(var(--spacing-12) * 2)',
  aspectRatio: '3 / 4',
  objectFit: 'cover',
  borderRadius: 'var(--radius-container)',
};

/** Falls back to an icon until the picture of the rank exists. */
function CharacterImage({ rank }: { rank: string }) {
  const src = characterImage(rank);
  if (src) return <img src={src} alt="" style={imageStyle} />;
  return (
    <VStack align="center" justify="center" style={{ ...imageStyle, background: 'var(--color-background-muted)' }}>
      <UserRound size={48} aria-hidden />
    </VStack>
  );
}

interface Props {
  rank: string;
  level: number;
  owned: OwnedItem[];
  equipped: Equipped;
  /** Without an id the item is taken off. */
  onEquip: (slot: Slot, itemId: string | undefined) => void;
}

export function CharacterCard({ rank, level, owned, equipped, onEquip }: Props) {
  const [picking, setPicking] = useState<Slot>();
  const worn = wornSet(wornItems(equipped, owned));
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack gap={4} align="center">
          <CharacterImage rank={rank} />
          <VStack gap={1}>
            <Heading level={2}>Charakter</Heading>
            <Text>Rang {rank} · Level {level}</Text>
            <Text type="supporting" size="xsm">Ausrüstung hilft nur gegen Bosse, XP ändert sie nicht. Doppelte Teile machen sie stärker.</Text>
          </VStack>
        </HStack>
        <List aria-label="Ausrüstung">
          {SLOTS.map(({ id, label }) => {
            const item = owned.find((i) => i.slot === id && i.id === equipped[id]);
            return (
              <ListItem
                key={id}
                startContent={<LootIcon item={item} slot={id} size={44} />}
                label={`${label}: ${item ? itemName(item) : 'leer'}`}
                description={item && <Text type="supporting" size="xsm">{itemText(item)}</Text>}
                endContent={<ChevronRight size={16} aria-hidden />}
                onClick={() => setPicking(id)}
              />
            );
          })}
        </List>
        <Text type="supporting" size="xsm">
          {!worn
            ? `Zwei Teile desselben Sets geben +${PAIR_PERCENT} % Schaden, drei eine besondere Fähigkeit.`
            : worn.count === SLOTS.length
              ? `Set ${worn.set.name} komplett: +${PAIR_PERCENT} % Schaden. ${worn.set.bonus}.`
              : `Set ${worn.set.name} ${worn.count} von 3: +${PAIR_PERCENT} % Schaden. Mit dem dritten Teil: ${worn.set.bonus}.`}
        </Text>
      </VStack>
      {picking && (
        <SlotDialog
          slot={picking}
          items={owned.filter((i) => i.slot === picking)}
          wornId={equipped[picking]}
          onPick={(id) => { onEquip(picking, id); setPicking(undefined); }}
          onClose={() => setPicking(undefined)}
        />
      )}
    </Card>
  );
}

interface SlotDialogProps {
  slot: Slot;
  items: OwnedItem[];
  wornId?: string;
  onPick: (itemId: string | undefined) => void;
  onClose: () => void;
}

function SlotDialog({ slot, items, wornId, onPick, onClose }: SlotDialogProps) {
  const label = SLOTS.find((s) => s.id === slot)?.label;
  const isWorn = items.some((i) => i.id === wornId);
  return (
    <Dialog isOpen onOpenChange={onClose}>
      <DialogHeader title={label} onOpenChange={onClose} />
      <VStack gap={3} padding={4}>
        {items.length === 0 ? (
          <Text type="supporting">Hier hast du noch nichts. Besiegte Bosse lassen Ausrüstung fallen.</Text>
        ) : (
          <List aria-label={label}>
            {items.map((i) => (
              <ListItem
                key={i.id}
                startContent={<LootIcon item={i} slot={i.slot} size={44} />}
                label={itemName(i)}
                description={<Text type="supporting" size="xsm">{RARITY_LABEL[i.rarity]} · Set {setOf(i).name} · {itemText(i)}</Text>}
                endContent={i.id === wornId && <Text type="supporting" size="xsm">Angelegt</Text>}
                isSelected={i.id === wornId}
                onClick={() => (i.id === wornId ? onClose() : onPick(i.id))}
              />
            ))}
          </List>
        )}
        {isWorn && <Button label="Ablegen" variant="secondary" width="100%" onClick={() => onPick(undefined)} />}
      </VStack>
    </Dialog>
  );
}
