import {
  Bone, Clock, CloudLightning, Cog, Eye, Feather, Flower2, Gem, Hammer, Heart, Link, type LucideIcon, Moon, PawPrint, Pickaxe,
  Rose, Shield, Snowflake, Spline, Stamp, Sword, Swords, WandSparkles, Watch, Wind, Zap,
} from 'lucide-react';
import type { Item, Slot } from './loot';

const SLOT_ICON: Record<Slot, LucideIcon> = { weapon: Sword, armor: Shield, amulet: Gem };

const ICONS: Record<string, LucideIcon> = {
  'wolf-dagger': Bone,
  'wolf-pelt': PawPrint,
  'wolf-eye': Eye,
  'witch-staff': WandSparkles,
  'witch-veil': Wind,
  'golem-plate': Snowflake,
  'golem-heart': Heart,
  'golem-hammer': Hammer,
  'knight-mail': Link,
  'knight-flail': Swords,
  'knight-seal': Stamp,
  'bull-spear': Pickaxe,
  'bull-stone': Zap,
  'bull-harness': CloudLightning,
  'dream-catcher': Feather,
  'dream-cloak': Moon,
  'thorn-whip': Spline,
  'thorn-armor': Rose,
  'thorn-blossom': Flower2,
  'clock-gear': Cog,
  'clock-armor': Watch,
  'clock-hand': Clock,
};

/** Items without an icon of their own, and empty slots, show the one of the slot. */
export function LootIcon({ item, slot, size }: { item?: Item; slot: Slot; size: number }) {
  const Icon = (item && ICONS[item.id]) ?? SLOT_ICON[slot];
  return <Icon size={size} aria-hidden />;
}
