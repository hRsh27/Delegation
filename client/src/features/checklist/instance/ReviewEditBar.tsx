import { cn } from '@/lib/utils';
import { useUndoHistory } from '@/lib/useUndoHistory';
import { UndoRedoButtons } from './UndoRedoButtons';

export const DIVIDED = 'border-t border-border/60 pt-3';

interface ReviewEditBarProps {
  runId: string;
  onShow?: (itemId: string) => void;
  className?: string;
}

/** Names the last change next to Undo and Redo. It only appears once there is a change to take back. */
export const ReviewEditBar = ({ runId, onShow, className = DIVIDED }: ReviewEditBarProps) => {
  const { undoable, redoable } = useUndoHistory(runId);
  if (!undoable && !redoable) return null;
  return (
    <div className={cn('flex items-center justify-between gap-3', className)}>
      <p className="min-w-0 flex-1 t-meta font-display text-text-muted" aria-live="polite">
        {undoable ? [`${undoable.label}.`, undoable.detail].filter(Boolean).join(' ') : `Undone: ${redoable?.label}`}
      </p>
      <UndoRedoButtons runId={runId} onShow={onShow} />
    </div>
  );
};
