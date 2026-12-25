import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/Stack';
import { Switch } from '@astryxdesign/core/Switch';
import { Text } from '@astryxdesign/core/Text';
import { CARDS } from './cards';
import { type KnowledgeState, TOPICS } from './lib';
import { updateKnowledge } from './store';

/** Stores the choice on closing, so the feed behind it is rebuilt only once. */
export function TopicsDialog({ state, onClose }: { state: KnowledgeState; onClose: () => void }) {
  const [off, setOff] = useState(state.topicsOff);
  const close = () => {
    const topicsOff = TOPICS.map((t) => t.id).filter((id) => off.includes(id));
    void updateKnowledge((s) => ({ ...s, topicsOff }));
    onClose();
  };
  return (
    <Dialog isOpen onOpenChange={close}>
      <DialogHeader title="Themen" onOpenChange={close} />
      <VStack gap={4} padding={4}>
        {TOPICS.map(({ id, label }) => {
          const isOn = !off.includes(id);
          const cards = CARDS.filter((c) => c.topic === id);
          return (
            <Switch
              key={id}
              label={label}
              description={`${cards.filter((c) => state.seen[c.id]).length} von ${cards.length} gelesen`}
              value={isOn}
              // One topic has to stay on, or there would be nothing to read.
              isDisabled={isOn && off.length === TOPICS.length - 1}
              onChange={(on) => setOff(on ? off.filter((t) => t !== id) : [...off, id])}
              labelPosition="start"
              labelSpacing="spread"
              width="100%"
            />
          );
        })}
        {state.hidden.length > 0 && (
          <Button label={`Ausgeblendete zurückholen (${state.hidden.length})`} onClick={() => void updateKnowledge((s) => ({ ...s, hidden: [] }))} />
        )}
        <Text type="supporting" size="sm">Die Karten sind eigene Kurzfassungen und ersetzen keinen ärztlichen oder finanziellen Rat.</Text>
      </VStack>
    </Dialog>
  );
}
