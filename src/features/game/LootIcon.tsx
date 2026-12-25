import { Gem, type LucideIcon, Shield, Sword } from 'lucide-react';
import type { Item, Slot } from './loot';

const SLOT_ICON: Record<Slot, LucideIcon> = { weapon: Sword, armor: Shield, amulet: Gem };
const images = import.meta.glob<string>('../../assets/loot/*.webp', { eager: true, query: '?url', import: 'default' });

/** Picture of an item in the colour of its rarity; an empty slot shows an icon. */
export function LootIcon({ item, slot, size, isHidden }: { item?: Item; slot: Slot; size: number; isHidden?: boolean }) {
  const Icon = SLOT_ICON[slot];
  return (
    <div className="loot-tile" data-rarity={item?.rarity} data-hidden={isHidden || undefined} style={{ width: size, height: size }}>
      {item ? <img src={images[`../../assets/loot/${item.id}.webp`]} alt="" /> : <Icon size={size / 2} aria-hidden />}
    </div>
  );
}
