import { Check, RotateCcw, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PriorityChip } from '../../../components/priorityChip';
import { SwipeRow } from '../../../components/swipeRow/SwipeRow';
import { TagChips } from '../../../components/tagChip';
import { PRIORITY_MAP } from '../../tasks/taskDisplay';
import { TodoCheck } from '../TodoParts';
import { phoneTodoDue } from './phoneTodoDisplay';
import type { Todo } from '../../../api/todos';

interface PhoneTodoRowProps {
  todo: Todo;
  now: Date;
  /** The heading above already names the day. */
  underHeading?: boolean;
  /** No line under the last row of a group. */
  last: boolean;
  onOpen: (todo: Todo) => void;
  onComplete: (todo: Todo) => void;
  onDelete?: (todo: Todo) => void;
}

/** One to-do: tick or swipe right to finish it, swipe left to delete it, tap to open it. */
export const PhoneTodoRow = ({ todo, now, underHeading = false, last, onOpen, onComplete, onDelete }: PhoneTodoRowProps) => {
  const due = phoneTodoDue(todo, now, underHeading);
  // Medium is what every new to-do starts with, so only the other two say something.
  const showPriority = !todo.completed && todo.priority !== 'medium';
  const row = (
    <div className={cn('relative flex min-h-15 items-center bg-surface', !last && "after:absolute after:right-0 after:bottom-0 after:left-13 after:h-px after:bg-border/50 after:content-['']")}>
      <TodoCheck todo={todo} onToggle={onComplete} className={cn('ml-1', todo.completed && '[&>span]:border-success-strong [&>span]:bg-success-strong')} />
      <button
        type="button"
        onClick={() => onOpen(todo)}
        className="flex min-w-0 flex-1 cursor-pointer flex-col justify-center gap-0.5 self-stretch py-2.5 pr-3 pl-1 text-left outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]"
      >
        <span data-view-key={todo.id} className={cn('line-clamp-2 break-words t-card font-display font-semibold text-text', todo.completed && 'text-text-muted line-through decoration-text-muted/60')}>{todo.text}</span>
        {(due || showPriority || !!todo.tags?.length) && (
          <span className="flex min-w-0 items-center gap-2 t-meta text-text-muted [&_.h-7]:h-5">
            {due && <span className={cn('shrink-0 tabular-nums', due.late && 'font-semibold text-alert dark:text-danger')}>{due.text}</span>}
            {showPriority && <PriorityChip meta={PRIORITY_MAP[todo.priority]} />}
            <TagChips tags={todo.tags} />
          </span>
        )}
      </button>
    </div>
  );
  if (!onDelete) return row;
  return (
    <SwipeRow
      solid
      right={{ label: todo.completed ? 'Not done' : 'Done', icon: todo.completed ? <RotateCcw size={18} aria-hidden /> : <Check size={18} aria-hidden />, tone: 'success', onTrigger: () => onComplete(todo) }}
      left={{ label: 'Delete', icon: <Trash2 size={18} aria-hidden />, tone: 'danger', onTrigger: () => onDelete(todo) }}
    >
      {row}
    </SwipeRow>
  );
};
