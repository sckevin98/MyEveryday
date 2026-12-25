import { Button } from '@astryxdesign/core/Button';
import { useToast } from '@astryxdesign/core/Toast';
import type { Undo } from './undoable';

/** Says what just happened and offers to take it back. */
export function useUndo(): (body: string, undo: Undo) => void {
  const toast = useToast();
  return (body, undo) => {
    const dismiss = toast({
      body,
      // One at a time: an older undo would be easy to mix up with the newest one.
      uniqueID: 'undo',
      endContent: (
        <Button
          label="Rückgängig"
          size="sm"
          variant="ghost"
          onClick={() => {
            void undo();
            dismiss();
          }}
        />
      ),
    });
  };
}
