import { Card } from '@astryxdesign/core/Card';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { itemName, ITEMS, type OwnedItem, type Rarity, RARITY_LABEL } from './loot';
import { LootIcon } from './LootIcon';

const SOURCE: Record<Rarity, string> = { common: 'von Tagesbossen', rare: 'manchmal von Tagesbossen', epic: 'von Wochenbossen' };

/** Every item of the game; missing ones only as a shadow. */
export function AlbumCard({ owned }: { owned: OwnedItem[] }) {
  const missing = ITEMS.length - owned.length;
  return (
    <Card padding={4}>
      <VStack gap={4}>
        <HStack justify="between" align="center" gap={2}>
          <Text weight="semibold">Sammlung</Text>
          <Text type="supporting" size="sm">{missing ? `Noch ${missing} bis komplett` : 'Komplett'}</Text>
        </HStack>
        {(['common', 'rare', 'epic'] as const).map((rarity) => {
          const items = ITEMS.filter((i) => i.rarity === rarity);
          return (
            <VStack key={rarity} gap={2}>
              <Text type="supporting" size="xsm">
                {RARITY_LABEL[rarity]}, {SOURCE[rarity]}: {owned.filter((i) => i.rarity === rarity).length} von {items.length}
              </Text>
              <div className="trophy-grid">
                {items.map((i) => {
                  const own = owned.find((o) => o.id === i.id);
                  return (
                    <VStack key={i.id} gap={1} align="center">
                      <div className="loot-tile" data-rarity={rarity} data-hidden={!own || undefined}><LootIcon item={i} slot={i.slot} size={26} /></div>
                      <Text type="supporting" size="xsm" justify="center">{own ? itemName(own) : '???'}</Text>
                    </VStack>
                  );
                })}
              </div>
            </VStack>
          );
        })}
      </VStack>
    </Card>
  );
}
