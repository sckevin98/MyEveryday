import { Card } from '@astryxdesign/core/Card';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { ITEMS, itemName, LOOT, type OwnedItem, PAIR_PERCENT, SETS } from './loot';
import { LootIcon } from './LootIcon';

/** Every item of the game, one row per set; missing ones only as a shadow. */
export function AlbumCard({ owned }: { owned: OwnedItem[] }) {
  const missing = ITEMS.length - owned.length;
  return (
    <Card padding={4}>
      <VStack gap={4}>
        <VStack gap={0.5}>
          <HStack justify="between" align="center" gap={2}>
            <Text weight="semibold">Sammlung</Text>
            <Text type="supporting" size="sm">{missing ? `Noch ${missing} bis komplett` : 'Komplett'}</Text>
          </HStack>
          <Text type="supporting" size="xsm">
            2 getragene Teile eines Sets geben +{PAIR_PERCENT} % Schaden, 3 auch die Fähigkeit. Epische Teile kommen von Wochenbossen, alle anderen aus den Truhen der Tagesbosse.
          </Text>
        </VStack>
        {SETS.map((set) => {
          const have = LOOT[set.id].flatMap((i) => owned.find((o) => o.id === i.id) ?? []);
          return (
            <HStack key={set.id} gap={3} align="center">
              <HStack gap={1} role="img" aria-label={have.length ? have.map(itemName).join(', ') : 'Noch kein Teil'}>
                {LOOT[set.id].map((i) => <LootIcon key={i.id} item={i} slot={i.slot} size={48} isHidden={!have.some((h) => h.id === i.id)} />)}
              </HStack>
              <VStack gap={0}>
                <Text size="sm" weight="semibold">{set.name} {have.length}/3</Text>
                <Text type="supporting" size="xsm">{set.bonus}</Text>
              </VStack>
            </HStack>
          );
        })}
      </VStack>
    </Card>
  );
}
