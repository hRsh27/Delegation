import { memo, type TouchEventHandler } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ItemDraft } from '../../itemDraft';
import { questionFacts } from '../questionSettings';
import { questionTypeOf } from '../questionTypes';
import { questionToggleId } from '../reveal';

interface QuestionPhoneRowProps {
  draft: ItemDraft;
  index: number;
  problem: string | null;
  onOpen: (key: string) => void;
  className?: string;
}

/** Tap to edit, press and hold to drag. The sheet it opens has Move up and Move down for everyone else. */
export const QuestionPhoneRow = memo(({ draft, index, problem, onOpen, className }: QuestionPhoneRowProps) => {
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: draft.key });
  const label = draft.label.trim();
  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      aria-label={`Question ${index + 1}`}
      data-question-key={draft.key}
      className={cn('bg-surface', isDragging && 'relative z-10 opacity-60', className)}
    >
      <button
        type="button"
        id={questionToggleId(draft.key)}
        aria-haspopup="dialog"
        onTouchStart={listeners?.onTouchStart as TouchEventHandler | undefined}
        onClick={() => onOpen(draft.key)}
        className="flex min-h-16 w-full cursor-pointer touch-manipulation select-none items-center gap-3 px-3 py-2 text-left outline-none transition-colors duration-150 [-webkit-touch-callout:none] hover:bg-surface-hover/60 active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40"
      >
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-full t-meta font-display font-semibold tabular-nums', problem ? 'bg-danger/10 text-danger' : 'bg-surface-hover text-text-secondary')}>{index + 1}</span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className={cn('line-clamp-2 break-words t-card font-display font-semibold leading-snug', label ? 'text-text' : 'text-text-muted')}>{label || 'Untitled question'}</span>
            {problem ? (
              <span className="line-clamp-2 t-meta font-semibold text-danger">{problem}</span>
            ) : (
              <span className="line-clamp-1 t-meta text-text-muted">
                {draft.isCritical && <span className="font-semibold text-danger">Critical · </span>}
                {[questionTypeOf(draft).label, ...questionFacts(draft).slice(0, 1)].join(' · ')}
              </span>
            )}
          </span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-text-light" aria-hidden="true" />
      </button>
    </article>
  );
});
QuestionPhoneRow.displayName = 'QuestionPhoneRow';
