import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '../../../components';
import { HoldReasonLine } from '../../../components/workCard';
import { useAuth } from '../../../context/AuthContext';
import { getTaskChecklistProgress } from '../../../lib/checklistProgress';
import { haptic } from '../../../lib/haptics';
import { useSharedNow } from '../../../lib/useSharedNow';
import { useApprovers } from '../../checklist/useApprovalCover';
import type { Task } from '../../../api/task';
import { useHeldStatuses, withHeldStatus } from '../heldMoves';
import { TURN_LABEL, groupByTurn, type TurnAction } from '../taskTurn';
import { useQuickMove } from '../useQuickMove';
import { TaskNewsChip } from '../TaskNewsChip';
import { taskNewsOf } from '../taskNews';
import { useTaskStatusMove } from '../useTaskStatusMove';
import { PhoneAvatar } from './PhoneAvatar';
import { phoneDue, phonePeople, phoneStatusOf } from './phoneTaskDisplay';

const ROW_CLASS =
  "relative flex items-center after:absolute after:right-0 after:bottom-0 after:left-16 after:h-px after:bg-border/50 after:content-[''] last:after:hidden";

interface RowProps {
  task: Task;
  now: number;
  userId?: string;
  nameOf: (id: string) => string | undefined;
  isNew: boolean;
  action?: TurnAction;
  onOpen: (task: Task) => void;
  onAct?: (task: Task, action: TurnAction) => void;
}

const Row = ({ task, now, userId, nameOf, isNew, action, onOpen, onAct }: RowProps) => {
  const status = phoneStatusOf(task, action === 'review');
  const due = phoneDue(task, now);
  const people = phonePeople(task, userId, nameOf);
  return (
    <li className={ROW_CLASS}>
      <button
        type="button"
        onClick={() => onOpen(task)}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2.5 pl-3 text-left outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]"
      >
        <PhoneAvatar name={people.names[0]} status={status} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span data-view-key={task.id} className="line-clamp-2 break-words t-card font-display font-semibold text-text">{task.title}</span>
          <span className="flex min-w-0 gap-1 t-meta text-text-muted">
            <span className="sr-only">{status.label}.</span>
            {isNew && !taskNewsOf(task, now) && <span className="shrink-0 font-semibold text-success-strong dark:text-success">New ·</span>}
            <span className="truncate">{people.label}</span>
            <span className={cn('shrink-0 tabular-nums', due.late && 'font-semibold text-alert dark:text-danger')}>· {due.text}</span>
          </span>
          {task.status === 'on_hold' && <HoldReasonLine reason={task.holdReason} />}
          <TaskNewsChip task={task} className="self-start" />
        </span>
        {!action && <ChevronRight size={16} className="mr-3 shrink-0 text-text-light" aria-hidden="true" />}
      </button>
      {action && onAct && (
        <button
          type="button"
          onClick={() => { haptic('tap'); onAct(task, action); }}
          aria-label={`${TURN_LABEL[action]}: ${task.title}`}
          className="group flex min-h-11 shrink-0 cursor-pointer items-center pr-3 pl-2 outline-none [-webkit-tap-highlight-color:transparent]"
        >
          <span className="flex h-8 items-center rounded-full bg-primary-600 px-3.5 t-meta font-display font-semibold text-white transition-[background-color,scale] duration-150 ease-out group-active:scale-[0.985] group-focus-visible:ring-2 group-focus-visible:ring-primary-500/40">
            {TURN_LABEL[action]}
          </span>
        </button>
      )}
    </li>
  );
};

const GROUP_CLASS = 'overflow-clip rounded-2xl bg-surface';

interface PhoneTaskListProps {
  tasks: Task[];
  assigneeNames: Map<string, string>;
  newlyAssignedTaskIds: Set<string>;
  /** False while more pages are still to load, when a count would be too low. */
  complete: boolean;
  onOpen: (task: Task) => void;
}

/** Delegations on a phone, split by who has to act. The one button on a row is this person's next step. */
export const PhoneTaskList = ({ tasks, assigneeNames, newlyAssignedTaskIds, complete, onOpen }: PhoneTaskListProps) => {
  const { user } = useAuth();
  const approvers = useApprovers();
  const heldStatuses = useHeldStatuses();
  const quickMove = useQuickMove();
  const { requestMove, statusRemarkDialog } = useTaskStatusMove();
  const now = useSharedNow();
  const groups = useMemo(
    () => groupByTurn(tasks.map((task) => withHeldStatus(task, heldStatuses)), user, approvers),
    [tasks, heldStatuses, user, approvers],
  );

  const act = (task: Task, action: TurnAction) => {
    if (action === 'start' || action === 'resume') { quickMove(task, 'in_progress'); return; }
    const { totalItems, doneItems } = getTaskChecklistProgress(task);
    if (action === 'finish' && doneItems === totalItems) requestMove(task, 'pending_approval');
    else onOpen(task);
  };

  const rowProps = { now, userId: user?.id, nameOf: (id: string) => assigneeNames.get(id), onOpen };
  const sections = [
    { title: 'Your turn', rows: groups.mine.map(({ task, action }) => ({ task, action })) },
    { title: 'With others', rows: groups.others.map((task) => ({ task, action: undefined })) },
    { title: 'Done', rows: groups.done.map((task) => ({ task, action: undefined })) },
  ].filter((section) => section.rows.length);

  return (
    <div className="flex flex-col gap-4">
      {sections.map(({ title, rows }) => (
        <section key={title} aria-label={title} className="flex flex-col gap-1.5">
          <h2 className="flex items-baseline gap-1.5 px-1 t-meta font-display font-semibold text-text-secondary">
            {title}
            {complete && <span className="font-medium tabular-nums text-text-light">{rows.length}</span>}
          </h2>
          <ul className={GROUP_CLASS}>
            {rows.map(({ task, action }) => (
              <Row key={task.id} task={task} action={action} isNew={newlyAssignedTaskIds.has(task.id)} onAct={act} {...rowProps} />
            ))}
          </ul>
        </section>
      ))}
      {statusRemarkDialog}
    </div>
  );
};

export const PhoneTaskListSkeleton = () => (
  <ul className={GROUP_CLASS} role="status" aria-label="Loading delegations">
    {Array.from({ length: 6 }, (_, i) => (
      <li key={i} className={cn(ROW_CLASS, 'gap-3 px-3 py-2.5')}>
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-4/5 rounded-md" />
          <Skeleton className="h-3 w-2/5 rounded-md" />
        </div>
      </li>
    ))}
  </ul>
);
