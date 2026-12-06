import { memo } from 'react';
import { cn } from '@/lib/utils';
import { TagChip } from '../../components';
import { TAT_LOOK } from '../../components/tatChip/tatLook';
import type { TatState } from '../../lib/tat';
import { useSharedNow } from '../../lib/useSharedNow';
import { taskTat } from './taskTat';
import { taskCode } from './taskDisplay';
import { formatShortDate, taskAssigneeIds, type CardFieldVisibility } from './cardFields';
import { getTaskChecklistProgress } from '../../lib/checklistProgress';
import type { Task } from '../../api/task';

interface TaskListViewProps {
  tasks: Task[];
  departmentNames?: Map<string, string>;
  assigneeNames?: Map<string, string>;
  onOpen: (task: Task, mode?: 'view' | 'edit') => void;
  fields: CardFieldVisibility;
  newlyAssignedTaskIds?: Set<string>;
}

type PillKey = Task['status'] | 'declined';

const STATUS_PILL: Record<PillKey, { label: string; tone: string }> = {
  draft: { label: 'Draft', tone: 'bg-surface-hover text-text-muted' },
  todo: { label: 'To do', tone: 'bg-surface-hover text-text-secondary' },
  in_progress: { label: 'In progress', tone: 'bg-primary-500/15 text-primary-700 dark:text-primary-300' },
  pending_approval: { label: 'In review', tone: 'bg-gold/15 text-gold-deep dark:text-gold' },
  done: { label: 'Done', tone: 'bg-success/15 text-success' },
  on_hold: { label: 'On hold', tone: 'bg-warning/15 text-warning' },
  declined: { label: 'Declined', tone: 'bg-danger/15 text-danger' },
};

const PRIORITY_PILL: Record<Task['priority'], { label: string; tone: string }> = {
  high: { label: 'High', tone: 'bg-danger text-white' },
  medium: { label: 'Medium', tone: 'bg-warning/15 text-warning' },
  low: { label: 'Low', tone: 'bg-surface-hover text-text-secondary' },
};

const TAT_TEXT: Record<TatState, string> = {
  on_track: 'text-vivid-sky-text',
  due_today: 'text-gold-deep dark:text-gold',
  late: 'text-danger',
  done_on_time: 'text-success',
  done_late: 'text-status-progress',
  none: 'hidden',
};

const PILL = 'inline-flex h-7 shrink-0 items-center rounded-full px-3 t-meta font-display font-bold';

const TaskTat = ({ task }: { task: Task }) => {
  const { state } = taskTat(task, useSharedNow());
  return <span className={cn('ml-auto shrink-0 t-meta font-display font-bold', TAT_TEXT[state])}>{TAT_LOOK[state].label}</span>;
};

const TaskListViewComponent = ({
  tasks,
  departmentNames,
  assigneeNames,
  onOpen,
  fields,
  newlyAssignedTaskIds,
}: TaskListViewProps) => (
  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(20.5rem,1fr))]">
    {tasks.map((task, index) => {
      const checklist = getTaskChecklistProgress(task);
      const department = task.departmentId ? departmentNames?.get(task.departmentId) : undefined;
      const owners = taskAssigneeIds(task).map((id) => assigneeNames?.get(id)).filter((n): n is string => !!n);
      const pill = STATUS_PILL[task.declinedAt ? 'declined' : task.status];
      const priority = PRIORITY_PILL[task.priority];
      const meta = [
        fields.assignee && (owners.length ? owners.join(', ') : 'Unassigned'),
        fields.department && department,
        fields.dueDate && task.dueDate && `Due ${formatShortDate(task.dueDate)}`,
        checklist.progress !== null && fields.subtasks && `${checklist.progress}% checked`,
      ].filter(Boolean).join(' • ');

      return (
        <li key={task.id}>
          <div
            role="button"
            tabIndex={0}
            onClick={() => onOpen(task)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              onOpen(task);
            }}
            className="flex h-full flex-col gap-2 rounded-2xl border border-border/60 bg-surface p-4 outline-none transition-all duration-200 ease-out cursor-pointer hover:border-primary-500/50 focus-visible:border-primary-500/50 focus-visible:ring-2 focus-visible:ring-primary-500/30 active:scale-[0.985] active:bg-surface-hover/50 [-webkit-tap-highlight-color:transparent]"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 t-meta font-display font-bold tabular-nums text-success">{String(index + 1).padStart(2, '0')}</span>
              <span className="shrink-0 rounded-md bg-surface-hover px-1.5 py-0.5 t-meta font-mono font-semibold text-text-secondary">{taskCode(task.id)}</span>
              {newlyAssignedTaskIds?.has(task.id) && (
                <span className="inline-flex h-5 shrink-0 items-center rounded-md bg-success px-1.5 t-meta font-display font-bold uppercase leading-none tracking-wide text-white">New</span>
              )}
              {fields.status && <span className={cn(PILL, 'ml-auto', pill.tone)}>{pill.label}</span>}
            </div>

            <span className="min-w-0 t-section font-display font-bold leading-snug text-text line-clamp-2 break-words">{task.title}</span>

            {meta && <span className="min-w-0 t-meta font-medium text-text-muted line-clamp-1">{meta}</span>}

            <div className="flex min-w-0 flex-wrap items-center gap-2 pt-1">
              {fields.priority && <span className={cn(PILL, priority.tone)}>{priority.label}</span>}
              {task.tags?.slice(0, 2).map((tag) => <TagChip key={tag.id} tag={tag} />)}
              {fields.dueDate && <TaskTat task={task} />}
            </div>
          </div>
        </li>
      );
    })}
  </ul>
);

export const TaskListView = memo(TaskListViewComponent);
