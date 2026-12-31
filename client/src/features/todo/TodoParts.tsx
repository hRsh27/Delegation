import { CalendarClock, Check, MoreVertical, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { WORK_META_CLASS, WORK_TITLE_CLASS } from '../../components/workCard';
import { PriorityChip } from '../../components/priorityChip';
import { TagChips } from '../../components/tagChip';
import { PRIORITY_MAP } from '../tasks/taskDisplay';
import { Dropdown } from '@/components/dropdown';
import { cn } from '@/lib/utils';
import { DatePicker } from '../../components';
import { flyTick } from '../../lib/flyTick';
import { addedLabel, dueLabel } from './todoDate';
import type { TodoStatusKey } from './todoStatus';
import type { TodoActions } from './todoActions';
import type { Todo } from '../../api/todos';

const ACTION_CLASS = 'flex size-8 items-center justify-center rounded-lg text-text-muted outline-none transition-colors duration-150 cursor-pointer hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:size-11';

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

export const TodoCheck = ({ todo, onToggle, className }: { todo: Todo; onToggle: (todo: Todo) => void; className?: string }) => (
  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation();
      if (!todo.completed) flyTick(e.currentTarget);
      onToggle(todo);
    }}
    aria-pressed={todo.completed}
    aria-label={todo.completed ? `Mark "${todo.text}" as not done` : `Mark "${todo.text}" as done`}
    className={cn('shrink-0 flex items-center justify-center size-11 rounded-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]', className)}
  >
    <span
      className={cn(
        'flex items-center justify-center size-6 rounded-full border-2 transition-all duration-200 ease-in-out active:scale-[0.985]',
        todo.completed ? 'bg-success border-success text-white' : 'border-border-hover text-transparent hover:border-success hover:text-success',
      )}
    >
      <Check key={todo.completed ? 'done' : 'undone'} size={14} strokeWidth={3.25} className={todo.completed ? 'animate-in zoom-in-50 duration-200 motion-reduce:animate-none' : undefined} />
    </span>
  </button>
);

export const TodoTitle = ({ todo }: { todo: Todo }) => (
  <p
    data-view-key={todo.id}
    title={`${todo.text}\n${addedLabel(todo.createdAt)}`}
    className={cn(
      WORK_TITLE_CLASS,
      'transition-colors duration-200',
      todo.completed && 'font-medium text-text-muted line-through decoration-text-muted/60',
    )}
  >
    {todo.text}
  </p>
);

interface TodoRowActionsProps {
  todo: Todo;
  actions: TodoActions;
  className?: string;
}

export const TodoRowActions = ({ todo, actions, className }: TodoRowActionsProps) => (
  <>
    <div
      onClick={stop}
      className={cn('hidden sm:flex shrink-0 items-center gap-0.5 transition-opacity duration-150 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-within:opacity-100', className)}
    >
      <DatePicker
        due
        commitOnClose
        align="end"
        value={todo.dueDate ? new Date(todo.dueDate) : null}
        onChange={(date) => actions.onSetDue(todo, date)}
        trigger={<button type="button" aria-label={`Set a due date for "${todo.text}"`} title="Set due date" className={ACTION_CLASS}>
          <CalendarClock size={16} aria-hidden="true" />
        </button>}
      />
      <button
        type="button"
        onClick={() => actions.onDelete(todo)}
        aria-label={`Delete "${todo.text}"`}
        title="Delete"
        className={cn(ACTION_CLASS, 'hover:bg-danger/10 hover:text-danger')}
      >
        <Trash2 size={16} aria-hidden="true" />
      </button>
    </div>

    <span className="shrink-0 sm:hidden" onClick={stop}>
      <Dropdown
        title="To-do"
        items={[
          { label: todo.completed ? 'Reopen' : 'Mark done', icon: todo.completed ? RotateCcw : Check, onClick: () => actions.onComplete(todo) },
          { label: 'Edit', icon: Pencil, onClick: () => actions.onEdit(todo) },
          { label: 'Delete', icon: Trash2, variant: 'destructive', onClick: () => actions.onDelete(todo) },
        ]}
        trigger={(
          <button
            type="button"
            aria-label={`More actions for "${todo.text}"`}
            className="flex items-center justify-center size-11 -my-2 -mr-1.5 rounded-lg text-text-muted hover:text-text hover:bg-surface-hover cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]"
          >
            <MoreVertical size={18} />
          </button>
        )}
      />
    </span>
  </>
);

const DUE_TONE: Partial<Record<TodoStatusKey, string>> = { overdue: 'font-semibold text-danger', today: 'font-semibold text-text' };

/** When it is due, and nothing else: red is only for late. */
export const TodoDue = ({ todo, status }: { todo: Todo; status: TodoStatusKey }) => {
  if (todo.completed || !todo.dueDate) return null;
  const due = dueLabel(todo.dueDate);
  return (
    <span className={cn(WORK_META_CLASS, DUE_TONE[status])}>
      {status === 'overdue' ? `Late • ${due}` : `Due ${due.replace(/^(Today|Tomorrow)/, (day) => day.toLowerCase())}`}
    </span>
  );
};

/** One row of chips: a long label is cut short, never pushed to a second row. */
export const TodoMeta = ({ todo, className }: { todo: Todo; className?: string }) => {
  if (todo.completed && !todo.tags?.length) return null;
  return (
    <div className={cn('flex min-w-0 items-center gap-1.5', className)}>
      {!todo.completed && <PriorityChip meta={PRIORITY_MAP[todo.priority]} />}
      <span className="contents sm:hidden"><TagChips tags={todo.tags} /></span>
      <span className="contents max-sm:hidden"><TagChips tags={todo.tags} max={2} /></span>
    </div>
  );
};
