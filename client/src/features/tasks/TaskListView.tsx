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
import { TaskDayHeading } from './TaskDayHeading';
import { TaskNewsChip } from './TaskNewsChip';
import { TaskStamp } from './TaskStamp';
import { TaskStatusChip } from './TaskStatusChip';
import { useTaskStatusMove } from './useTaskStatusMove';
import type { TaskDayGroup } from './taskDayGroups';
import type { Task } from '../../api/task';

interface TaskListViewProps {
  tasks: Task[];
  /** The same delegations by day, when the list is in date order. */
  groups: TaskDayGroup[] | null;
  moreToLoad: boolean;
  departmentNames?: Map<string, string>;
  assigneeNames?: Map<string, string>;
  onOpen: (task: Task, mode?: 'view' | 'edit') => void;
  fields: CardFieldVisibility;
  newlyAssignedTaskIds?: Set<string>;
}

const TaskTat = ({ task }: { task: Task }) => <TatText state={taskTat(task, useSharedNow()).state} className="ml-auto" />;

const TaskListViewComponent = ({
  tasks,
  groups,
  moreToLoad,
  departmentNames,
  assigneeNames,
  onOpen,
  fields,
  newlyAssignedTaskIds,
}: TaskListViewProps) => {
  const { requestMove, statusRemarkDialog } = useTaskStatusMove();

  const card = (task: Task) => {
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
              <TaskStamp task={task} />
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
  };

  return (
    <>
      {groups ? (
        <div className="flex flex-col gap-5">
          {groups.map((group, i) => (
            <section key={group.key} aria-label={group.label} className="flex flex-col gap-2">
              <h2 data-view-part="" className="px-1"><TaskDayHeading group={group} partial={moreToLoad && i === groups.length - 1} /></h2>
              <ul className={WORK_GRID_CLASS}>{group.tasks.map(card)}</ul>
            </section>
          ))}
        </div>
      ) : <ul className={WORK_GRID_CLASS}>{tasks.map(card)}</ul>}
      {statusRemarkDialog}
    </>
  );
};

export const TaskListView = memo(TaskListViewComponent);
