import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { HoldReasonLine } from '../../../components/workCard';
import { useAuth } from '../../../context/AuthContext';
import { getTaskChecklistProgress } from '../../../lib/checklistProgress';
import { useSharedNow } from '../../../lib/useSharedNow';
import { useApprovers } from '../../checklist/useApprovalCover';
import type { Task } from '../../../api/task';
import { useHeldStatuses, withHeldStatus } from '../heldMoves';
import { handInStatus } from '../taskStatusModel';
import { TURN_LABEL, groupByTurn, type TurnAction } from '../taskTurn';
import { useQuickMove } from '../useQuickMove';
import { TaskNewsChip } from '../TaskNewsChip';
import { taskNewsOf } from '../taskNews';
import { useTaskStatusMove } from '../useTaskStatusMove';
import { PhoneAvatar } from './PhoneAvatar';
import { PhoneListRow, PhoneListSection } from './PhoneListRow';
import { phoneDue, phonePeople, phoneStatusOf } from './phoneTaskDisplay';

interface RowProps {
  task: Task;
  now: number;
  userId?: string;
  nameOf: (id: string) => string | undefined;
  isNew: boolean;
  action?: TurnAction;
  onOpen: (task: Task) => void;
  onAct: (task: Task, action: TurnAction) => void;
}

const Row = ({ task, now, userId, nameOf, isNew, action, onOpen, onAct }: RowProps) => {
  const status = phoneStatusOf(task, action === 'review');
  const due = phoneDue(task, now);
  const people = phonePeople(task, userId, nameOf);
  return (
    <PhoneListRow
      id={task.id}
      title={task.title}
      avatar={<PhoneAvatar name={people.names[0]} status={status} />}
      onOpen={() => onOpen(task)}
      action={action && { label: TURN_LABEL[action], onClick: () => onAct(task, action) }}
      extra={(
        <>
          {task.status === 'on_hold' && <HoldReasonLine reason={task.holdReason} />}
          <TaskNewsChip task={task} className="self-start" />
        </>
      )}
    >
      <span className="flex min-w-0 gap-1">
        <span className="sr-only">{status.label}.</span>
        {isNew && !taskNewsOf(task, now) && <span className="shrink-0 font-semibold text-success-strong dark:text-success">New ·</span>}
        <span className="truncate">{people.label}</span>
        <span className={cn('shrink-0 tabular-nums', due.late && 'font-semibold text-alert dark:text-danger')}>· {due.text}</span>
      </span>
    </PhoneListRow>
  );
};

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
    if (action === 'finish' && doneItems === totalItems) requestMove(task, handInStatus(task));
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
        <PhoneListSection key={title} title={title} count={complete ? rows.length : undefined}>
          {rows.map(({ task, action }) => (
            <Row key={task.id} task={task} action={action} isNew={newlyAssignedTaskIds.has(task.id)} onAct={act} {...rowProps} />
          ))}
        </PhoneListSection>
      ))}
      {statusRemarkDialog}
    </div>
  );
};
