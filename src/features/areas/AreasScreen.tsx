import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Star } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { type Area, AREAS } from '../../shared/areas';
import { MAX_FAVORITES, setFavorites, useFavorites } from '../../shared/favorites';

export function AreasScreen() {
  const navigate = useNavigate();
  const favorites = useFavorites();
  const [isEditing, setEditing] = useState(false);
  if (!favorites) return null;

  const isFavorite = (a: Area) => favorites.some((f) => f.path === a.path);
  const isFull = favorites.length >= MAX_FAVORITES;
  const toggle = (a: Area) => void setFavorites(isFavorite(a) ? favorites.filter((f) => f.path !== a.path) : [...favorites, a]);

  return (
    <VStack gap={4}>
      <HStack justify="between" align="center" gap={2}>
        <Heading level={1}>Alle Bereiche</Heading>
        <Button label={isEditing ? 'Fertig' : 'Favoriten ändern'} variant={isEditing ? 'primary' : 'secondary'} onClick={() => setEditing(!isEditing)} />
      </HStack>
      {isEditing && (
        <Text>
          {isFull ? 'Drei Favoriten sind gewählt. Tippe einen an, um Platz zu machen.' : 'Tippe an, was unten in die Leiste soll.'}
        </Text>
      )}
      {[...new Set(AREAS.map((a) => a.group))].map((group) => (
        <VStack key={group} gap={2}>
          <Text weight="semibold">{group}</Text>
          <div className="area-grid">
            {AREAS.filter((a) => a.group === group).map((a) => (
              <button
                key={a.path}
                type="button"
                className="area-tile"
                style={{ backgroundImage: `linear-gradient(rgb(12 16 20 / 0.15), rgb(12 16 20 / 0.85)), url("${a.scene}")` }}
                aria-pressed={isEditing ? isFavorite(a) : undefined}
                disabled={isEditing && isFull && !isFavorite(a)}
                onClick={() => (isEditing ? toggle(a) : navigate(a.path))}
              >
                <a.icon size={20} aria-hidden />
                {a.label}
                {isEditing && <Star size={20} className="area-star" fill={isFavorite(a) ? 'currentColor' : 'none'} aria-hidden />}
              </button>
            ))}
          </div>
        </VStack>
      ))}
    </VStack>
  );
}
