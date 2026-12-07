import { memo } from 'react';
import { CalendarDays } from 'lucide-react';
import { DepartmentChip, TagChip, PriorityChip, IconChip } from '../../components';
import { TaskStatusChip } from './TaskStatusChip';
import { TatChip } from '../../components/tatChip';
import { CardProgress, WORK_CARD_CLASS, WORK_GRID_CLASS, WORK_NUMBER_CLASS, WORK_TITLE_CLASS, workNumber } from '../../components/workCard';
import { useSharedNow } from '../../lib/useSharedNow';
import { taskTat } from './taskTat';
import { avatarColorClass } from '../../lib/avatarColors';
import { getInitials } from '../../lib/getInitials';
import { PRIORITY_MAP } from './taskDisplay';
import { isOverdueTask } from './taskFilters';
import {
  subtaskProgress,
  taskAssigneeIds,
  formatShortDate,
  CATEGORY_CONFIG,
  type CardFieldVisibility,
} from './cardFields';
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

const dueLabel = (iso: string, overdue: boolean) => {
  const startOfDay = (d: Date) => new Date(d).setHours(0, 0, 0, 0);
  const days = Math.round((startOfDay(new Date(iso)) - startOfDay(new Date())) / 86_400_000);
  if (overdue && days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tmrw';
  if (days === -1) return 'Yday';
  return formatShortDate(iso);
};

const TaskTat = ({ task }: { task: Task }) => <TatChip tat={taskTat(task, useSharedNow())} compact hideNone />;

const TaskListViewComponent = ({
  tasks,
  departmentNames,
  assigneeNames,
  onOpen,
  fields,
  newlyAssignedTaskIds,
}: TaskListViewProps) => (
  <ul className={WORK_GRID_CLASS}>
    {tasks.map((task, index) => {
      const priority = PRIORITY_MAP[task.priority];
      const overdue = isOverdueTask(task);
      const progress = subtaskProgress(task);
      const checklist = getTaskChecklistProgress(task);
      const department = task.departmentId ? departmentNames?.get(task.departmentId) : undefined;
      const isNew = newlyAssignedTaskIds?.has(task.id);
      const owners = taskAssigneeIds(task)
        .map((id) => assigneeNames?.get(id))
        .filter((n): n is string => !!n);

      return (
        <li key={task.id}>
          <div
            role="button"
            tabIndex={0}
            onClick={() => onOpen(task)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpen(task);
              }
            }}
            className={WORK_CARD_CLASS}
          >
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={WORK_NUMBER_CLASS} title={`Number ${index + 1}`}>
                  {workNumber(index)}
                </span>
                {isNew && (
                  <span className="inline-flex h-5 shrink-0 items-center rounded-md bg-success px-1.5 t-meta font-display font-bold uppercase leading-none tracking-wide text-white" title="Newly assigned to you">
                    New
                  </span>
                )}
                {fields.assignee && (
                  <span className="ml-auto flex items-center -space-x-1.5 shrink-0" title={owners.length ? owners.join(', ') : 'Unassigned'}>
                    {owners.length ? (
                      <>
                        {owners.slice(0, 3).map((name, i) => (
                          <span key={name + i} className={`flex items-center justify-center size-6 rounded-full ring-2 ring-surface text-white t-meta font-bold ${avatarColorClass(name)}`}>
                            {getInitials(name)}
                          </span>
                        ))}
                        {owners.length > 3 && (
                          <span className="flex items-center justify-center size-6 rounded-full ring-2 ring-surface bg-surface-hover text-text-secondary t-meta font-bold">
                            +{owners.length - 3}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="flex items-center justify-center size-6 rounded-full border border-border-hover text-text-light t-meta font-bold">?</span>
                    )}
                  </span>
                )}
              </div>
              <span className={WORK_TITLE_CLASS}>
                {task.title}
              </span>
              {(task.category !== 'delegation' || progress || (fields.department && department)) && (
                <div className="flex items-center min-w-0 whitespace-nowrap t-meta font-medium text-text-muted">
                  {task.category !== 'delegation' && <span className="shrink-0">{CATEGORY_CONFIG[task.category].label}</span>}
                  {progress && (
                    <span className="tabular-nums shrink-0">
                      {task.category !== 'delegation' && ', '}Chk {progress.done}/{progress.total}
                    </span>
                  )}
                  {fields.department && department && (
                    <span className="sm:hidden min-w-0 truncate">
                      {(task.category !== 'delegation' || progress) && ', '}
                      {department}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap mt-auto">
              {fields.status && <TaskStatusChip status={task.status} declined={!!task.declinedAt} />}

              <PriorityChip meta={priority} />

              {fields.department && department && <DepartmentChip name={department} className="hidden sm:inline-flex" />}

              {fields.dueDate && task.dueDate && (
                <IconChip
                  icon={CalendarDays}
                  tone={overdue ? 'bg-danger' : 'bg-primary-700'}
                  label={dueLabel(task.dueDate, overdue)}
                  title={overdue ? 'Overdue' : 'Due date'}
                  className={overdue ? 'border-danger/30 text-danger' : undefined}
                />
              )}

              {fields.dueDate && <TaskTat task={task} />}

              {task.tags?.slice(0, 2).map((tag) => <TagChip key={tag.id} tag={tag} className="hidden sm:inline-flex" />)}
              {(task.tags?.length ?? 0) > 2 && (
                <span
                  className="hidden sm:inline t-meta font-semibold text-text-muted tabular-nums"
                  title={task.tags!.map((t) => t.name).join(', ')}
                >
                  +{task.tags!.length - 2}
                </span>
              )}

              {fields.subtasks && checklist.progress !== null && <CardProgress percent={checklist.progress} />}
            </div>
          </div>
        </li>
      );
    })}
  </ul>
);

export const TaskListView = memo(TaskListViewComponent);
