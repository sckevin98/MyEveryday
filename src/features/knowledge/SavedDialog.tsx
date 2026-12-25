import { HeartOff } from 'lucide-react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { IconButton } from '@astryxdesign/core/IconButton';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useUndo } from '../../shared/undo';
import { keyToDate, todayKey } from '../habits/lib';
import { cardById } from './cards';
import { type KnowledgeState, toggleSaved, TOPICS } from './lib';
import { updateKnowledge } from './store';

/** The collection, newest first. */
export function SavedDialog({ state, onClose }: { state: KnowledgeState; onClose: () => void }) {
  const showUndo = useUndo();
  const saved = Object.keys(state.saved).reverse().flatMap((id) => cardById.get(id) ?? []);

  const remove = async (id: string) => {
    const old = state.saved[id];
    await updateKnowledge((s) => toggleSaved(s, id, todayKey()));
    showUndo('Nicht mehr gemerkt', () => updateKnowledge((s) => ({ ...s, saved: { ...s.saved, [id]: old } })));
  };
  const repeatText = (id: string) => {
    const due = state.saved[id].due;
    if (!due) return 'Oft genug wiederholt';
    return due <= todayKey() ? 'Kommt heute wieder' : `Kommt wieder am ${keyToDate(due).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}`;
  };

  return (
    <Dialog isOpen onOpenChange={onClose} variant="fullscreen">
      <DialogHeader title="Gemerkte Karten" onOpenChange={onClose} />
      <div className="dialog-scroll">
        <VStack gap={5}>
          {saved.length === 0 && <Text>Tippe bei einer Karte auf das Herz. Sie steht dann hier und kommt nach 3, 10 und 30 Tagen noch einmal vorbei.</Text>}
          {saved.map((c) => (
            <HStack key={c.id} gap={2} align="start">
              <VStack gap={1} className="card-title">
                <Text type="supporting" size="xsm">{TOPICS.find((t) => t.id === c.topic)!.label} · {repeatText(c.id)}</Text>
                <Text weight="semibold">{c.title}</Text>
                <Text size="sm">{c.text}</Text>
                {c.action && <Text size="sm">Probier es aus: {c.action}</Text>}
                <Text type="supporting" size="xsm">{c.source}</Text>
              </VStack>
              <IconButton label={`„${c.title}“ nicht mehr merken`} variant="ghost" icon={<HeartOff size={18} />} onClick={() => void remove(c.id)} />
            </HStack>
          ))}
        </VStack>
      </div>
    </Dialog>
  );
}
