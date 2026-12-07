import { AlarmClock, CalendarClock, CalendarDays, Check, Clock3, MoreVertical, Pencil, RotateCcw, Trash2, type LucideIcon } from 'lucide-react';
import { IconChip, PriorityChip, StatusChip } from '../../components';
import { WORK_TITLE_CLASS } from '../../components/workCard';
import { PRIORITY_MAP } from '../tasks/taskDisplay';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { TodoDueMenu } from './TodoMenus';
import { addedLabel, dueLabel } from './todoDate';
import type { TodoStatusKey } from './todoStatus';
import type { TodoActions } from './todoActions';
import type { Todo } from '../../api/todos';

const ACTION_CLASS = 'flex size-8 items-center justify-center rounded-lg text-text-muted outline-none transition-colors duration-150 cursor-pointer hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:size-11';

const DUE_CHIP: Record<Exclude<TodoStatusKey, 'done'>, { icon: LucideIcon; tone: string; frame?: string; text?: string; title: string }> = {
  overdue: { icon: AlarmClock, tone: 'bg-danger', frame: 'border-danger/30', text: 'text-danger', title: 'Overdue' },
  today: { icon: CalendarDays, tone: 'bg-warning', text: 'text-warning', title: 'Due today' },
  open: { icon: CalendarDays, tone: 'bg-primary-700', title: 'Due date' },
};

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

export const TodoCheck = ({ todo, onToggle, className }: { todo: Todo; onToggle: (todo: Todo) => void; className?: string }) => (
  <button
    type="button"
    onClick={(e) => { e.stopPropagation(); onToggle(todo); }}
    aria-pressed={todo.completed}
    aria-label={todo.completed ? `Mark "${todo.text}" as not done` : `Mark "${todo.text}" as done`}
    className={cn('shrink-0 flex items-center justify-center size-11 rounded-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]', className)}
  >
    <span
      className={cn(
        'flex items-center justify-center size-6 rounded-full border-2 transition-all duration-200 ease-in-out active:scale-90',
        todo.completed ? 'bg-success border-success text-white' : 'border-border-hover text-transparent hover:border-success hover:text-success',
      )}
    >
      <Check key={todo.completed ? 'done' : 'undone'} size={13} strokeWidth={3.25} className="animate-in zoom-in-50 duration-200 motion-reduce:animate-none" />
    </span>
  </button>
);

export const TodoTitle = ({ todo }: { todo: Todo }) => (
  <p
    title={todo.text}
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
      <button
        type="button"
        onClick={() => actions.onComplete(todo)}
        aria-label={todo.completed ? `Reopen "${todo.text}"` : `Mark "${todo.text}" as done`}
        title={todo.completed ? 'Reopen' : 'Mark as done'}
        className={ACTION_CLASS}
      >
        {todo.completed ? <RotateCcw size={15} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
      </button>
      <button type="button" onClick={() => actions.onEdit(todo)} aria-label={`Edit "${todo.text}"`} title="Edit" className={ACTION_CLASS}>
        <Pencil size={15} aria-hidden="true" />
      </button>
      <TodoDueMenu value={todo.dueDate ? new Date(todo.dueDate) : null} onChange={(date) => actions.onSetDue(todo, date)}>
        <button type="button" aria-label={`Set a due date for "${todo.text}"`} title="Set due date" className={ACTION_CLASS}>
          <CalendarClock size={15} aria-hidden="true" />
        </button>
      </TodoDueMenu>
      <button
        type="button"
        onClick={() => actions.onDelete(todo)}
        aria-label={`Delete "${todo.text}"`}
        title="Delete"
        className={cn(ACTION_CLASS, 'hover:bg-danger/10 hover:text-danger')}
      >
        <Trash2 size={15} aria-hidden="true" />
      </button>
    </div>

    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          onClick={stop}
          aria-label={`More actions for "${todo.text}"`}
          className="sm:hidden shrink-0 flex items-center justify-center size-11 -my-2 -mr-1.5 rounded-lg text-text-muted hover:text-text hover:bg-surface-hover cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]"
        >
          <MoreVertical size={17} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 rounded-xl p-1.5" onClick={stop}>
        <DropdownMenuItem onClick={() => actions.onComplete(todo)} className="gap-2.5 py-2 cursor-pointer">
          {todo.completed ? <RotateCcw size={14} /> : <Check size={14} />}
          <span className="text-sm font-medium">{todo.completed ? 'Reopen' : 'Mark done'}</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => actions.onEdit(todo)} className="gap-2.5 py-2 cursor-pointer">
          <Pencil size={14} />
          <span className="text-sm font-medium">Edit or set due date</span>
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={() => actions.onDelete(todo)} className="gap-2.5 py-2 cursor-pointer">
          <Trash2 size={14} />
          <span className="text-sm font-medium">Delete</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </>
);

interface TodoMetaProps {
  todo: Todo;
  status: TodoStatusKey;
  className?: string;
}

export const TodoMeta = ({ todo, status, className }: TodoMetaProps) => {
  const due = status !== 'done' && todo.dueDate ? todo.dueDate : null;
  const chip = status === 'done' ? null : DUE_CHIP[status];
  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {todo.completed ? (
        <StatusChip status="completed" label="Done" />
      ) : (
        <PriorityChip meta={PRIORITY_MAP[todo.priority]} />
      )}
      {due && chip && <IconChip icon={chip.icon} tone={chip.tone} label={dueLabel(due)} className={chip.frame} labelClassName={chip.text} title={chip.title} />}
      <span
        className={cn('inline-flex shrink-0 items-center gap-1 t-meta font-medium tabular-nums text-text-muted', due && 'max-sm:hidden')}
        title={`Added ${new Date(todo.createdAt).toLocaleString()}`}
      >
        <Clock3 className="size-3" aria-hidden="true" />
        {addedLabel(todo.createdAt)}
      </span>
    </div>
  );
};
