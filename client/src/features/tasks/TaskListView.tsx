import { memo } from 'react';
import { IconChip, TagChips } from '../../components';
import { HoldReasonLine, TatText, WORK_CARD_CLASS, WORK_GRID_CLASS, WORK_META_CLASS, WORK_TITLE_CLASS } from '../../components/workCard';
import { PriorityChip } from '../../components/priorityChip';
import { useSharedNow } from '../../lib/useSharedNow';
import { cn } from '@/lib/utils';
import { taskTat } from './taskTat';
import { PRIORITY_MAP } from './taskDisplay';
import { CATEGORY_CONFIG, taskAssigneeIds, taskCardMeta, type CardFieldVisibility } from './cardFields';
import { TaskMoveMenu } from './TaskMoveMenu';
import { TaskNewsChip } from './TaskNewsChip';
import { TaskStatusChip } from './TaskStatusChip';
import { useTaskStatusMove } from './useTaskStatusMove';
import type { Task } from '../../api/task';

interface TaskListViewProps {
  tasks: Task[];
  departmentNames?: Map<string, string>;
  assigneeNames?: Map<string, string>;
  onOpen: (task: Task, mode?: 'view' | 'edit') => void;
  fields: CardFieldVisibility;
  newlyAssignedTaskIds?: Set<string>;
}

const TaskTat = ({ task }: { task: Task }) => <TatText state={taskTat(task, useSharedNow()).state} className="ml-auto" />;

const TaskListViewComponent = ({
  tasks,
  departmentNames,
  assigneeNames,
  onOpen,
  fields,
  newlyAssignedTaskIds,
}: TaskListViewProps) => {
  const { requestMove, statusRemarkDialog } = useTaskStatusMove();
  return (
    <>
      <ul className={WORK_GRID_CLASS}>
        {tasks.map((task) => {
          const finished = task.status === 'done' || task.status === 'pending_approval';
          const meta = taskCardMeta(task, fields, {
            assignees: taskAssigneeIds(task).map((id) => assigneeNames?.get(id)).filter((n): n is string => !!n),
            department: task.departmentId ? departmentNames?.get(task.departmentId) : undefined,
            raisedBy: assigneeNames?.get(task.userId),
          });

          return (
            <li key={task.id}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => onOpen(task)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
                  e.preventDefault();
                  onOpen(task);
                }}
                className={cn(WORK_CARD_CLASS, 'justify-between p-3')}
              >
                <div className="flex min-w-0 items-start gap-2">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span data-view-key={task.id} className={WORK_TITLE_CLASS}>{task.title}</span>
                    {meta && <span className={WORK_META_CLASS}>{meta}</span>}
                    {task.status === 'on_hold' && <HoldReasonLine reason={task.holdReason} />}
                  </div>
                  <TaskMoveMenu task={task} onMove={requestMove} className="-mr-1 -mt-1 pointer-coarse:-mr-2 pointer-coarse:-mt-2" />
                </div>

                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
                  <TaskNewsChip task={task} otherwise={newlyAssignedTaskIds?.has(task.id) ? 'New' : null} className="shrink-0" />
                  {fields.status && <TaskStatusChip status={task.status} declined={!!task.declinedAt} />}
                  {fields.priority && !finished && <PriorityChip meta={PRIORITY_MAP[task.priority]} />}
                  <TagChips tags={task.tags} max={2} />
                  {fields.category && <IconChip icon={CATEGORY_CONFIG[task.category].icon} tone={CATEGORY_CONFIG[task.category].solid} label={CATEGORY_CONFIG[task.category].label} />}
                  {fields.dueDate && <TaskTat task={task} />}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {statusRemarkDialog}
    </>
  );
};

export const TaskListView = memo(TaskListViewComponent);
