import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { ReviewDialog } from './ReviewDialog';
import { moveToToday, useOverdue, useYesterdaysReview } from './store';

/** Look back and leftover tasks; renders nothing when both are settled. */
export function TodayCards() {
  const overdue = useOverdue();
  const review = useYesterdaysReview();
  const [isReviewing, setReviewing] = useState(false);
  if (!overdue || review === undefined) return null;
  return (
    <>
      {(!review || overdue.length > 0) && (
        <Card padding={3}>
          <VStack gap={2}>
            {!review && (
              <HStack justify="between" align="center" gap={2}>
                <Text>Rückblick auf gestern</Text>
                <Button label="Ausfüllen" size="sm" onClick={() => setReviewing(true)} />
              </HStack>
            )}
            {overdue.length > 0 && (
              <HStack justify="between" align="center" gap={2}>
                <Text>{overdue.length === 1 ? '1 Aufgabe ist' : `${overdue.length} Aufgaben sind`} von früher offen</Text>
                <Button label="Auf heute" size="sm" onClick={() => void moveToToday(overdue)} />
              </HStack>
            )}
          </VStack>
        </Card>
      )}
      {isReviewing && <ReviewDialog existing={review} onClose={() => setReviewing(false)} />}
    </>
  );
}
