import { Redo2, Undo2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { redoLast, undoLast, type UndoEntry } from '@/lib/undoRedo';
import { useUndoHistory } from '@/lib/useUndoHistory';
import { Button } from '../../../components';

interface UndoRedoButtonsProps {
  runId: string;
  /** Brings the question a step belongs to back on screen. */
  onShow?: (itemId: string) => void;
  /** Words next to the icons, where there is room for them. */
  labelled?: boolean;
  className?: string;
}

/** Steps back and forward through the changes made to one run. Both stay in place and grey out, so nothing jumps. */
export const UndoRedoButtons = ({ runId, onShow, labelled = false, className }: UndoRedoButtonsProps) => {
  const { undoable, redoable } = useUndoHistory(runId);

  const step = (word: 'Undo' | 'Redo', Icon: typeof Undo2, entry: UndoEntry | null, act: (scope: string) => Promise<void>, keys: string, edge: string) => (
    <Button
      variant="ghost"
      size="md"
      className={cn('h-11 rounded-none text-text-secondary focus-visible:ring-inset focus-visible:ring-offset-0 disabled:opacity-40', edge, labelled ? 'flex-1 font-display' : 'w-11 px-0')}
      disabled={!entry}
      onClick={() => {
        void act(runId);
        if (entry?.targetId) onShow?.(entry.targetId);
      }}
      aria-label={entry ? `${word}: ${entry.label}` : word}
      title={entry ? `${word}: ${entry.label} (${keys})` : `Nothing to ${word.toLowerCase()}`}
    >
      <Icon size={18} aria-hidden />
      {labelled && word}
    </Button>
  );

  return (
    <div role="group" aria-label="Undo and redo" className={cn('flex shrink-0 divide-x divide-border rounded-lg border border-border', className)}>
      {step('Undo', Undo2, undoable, undoLast, 'Ctrl+Z', 'rounded-l-[7px]')}
      {step('Redo', Redo2, redoable, redoLast, 'Ctrl+Y', 'rounded-r-[7px]')}
    </div>
  );
};
