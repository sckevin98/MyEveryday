import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { XP } from '../game/engine';
import { REVIEW_QUESTIONS, type Review } from './lib';
import { saveReview } from './store';

export function ReviewDialog({ existing, onClose }: { existing: Review | null; onClose: () => void }) {
  const [answers, setAnswers] = useState<Record<string, boolean>>(existing?.answers ?? {});
  const [gratitude, setGratitude] = useState(existing?.gratitude ?? '');
  const isComplete = REVIEW_QUESTIONS.every((q) => q.id in answers);

  return (
    <Dialog isOpen onOpenChange={(open) => !open && onClose()} variant="fullscreen" purpose="form">
      <DialogHeader title="Rückblick auf gestern" onOpenChange={(open) => !open && onClose()} />
      <div className="dialog-scroll">
        <VStack gap={5}>
          {REVIEW_QUESTIONS.map((q) => (
            <VStack key={q.id} gap={2}>
              <Text weight="semibold">{q.label}</Text>
              <HStack gap={2}>
                {[true, false].map((v) => (
                  <ToggleButton
                    key={String(v)}
                    label={`${q.label} ${v ? 'Ja' : 'Nein'}`}
                    isPressed={answers[q.id] === v}
                    onPressedChange={() => setAnswers((a) => ({ ...a, [q.id]: v }))}
                  >
                    {v ? 'Ja' : 'Nein'}
                  </ToggleButton>
                ))}
              </HStack>
            </VStack>
          ))}
          <TextInput label="Wofür bist du dankbar?" isOptional value={gratitude} onChange={setGratitude} />
        </VStack>
      </div>
      <div className="dialog-footer">
        <Text type="supporting" size="sm">Ein Nein kostet nichts. +{XP.review} XP Disziplin</Text>
        <Button
          label="Speichern"
          variant="primary"
          isDisabled={!isComplete}
          clickAction={async () => {
            await saveReview(answers, gratitude.trim());
            onClose();
          }}
        />
      </div>
    </Dialog>
  );
}
