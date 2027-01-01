import { ExternalLink, MoreHorizontal, Trash2 } from "lucide-react";
import { runsDelegations } from './taskPermissions';
import { useDeleteTaskMutation, usePrefetchTask } from "./hook";
import { useAuth } from "../../context/AuthContext";
import { OWN_SCOPE_ROLES } from "../../api/auth";
import { TaskVerifyActions } from "./TaskVerifyActions";
import { canApproveTicket, isFinalApproval, taskApprovalSubject } from "../../lib/ticketApproval";
import { useApprovers } from "../checklist/useApprovalCover";
import { useSharedNow } from "../../lib/useSharedNow";
import { PRIORITY_MAP } from "./taskDisplay";
import { taskMoves } from "./taskMoves";
import { taskTat } from "./taskTat";
import { TaskSourceBadge } from "./TaskSourceBadge";
import { TaskFlowChips } from "./TaskFlowChips";
import { TaskNewsChip } from "./TaskNewsChip";
import { TaskStatusChip } from "./TaskStatusChip";
import { PriorityChip } from "../../components/priorityChip";
import { TagChips } from "../../components/tagChip";
import { IconChip } from "../../components/iconChip";
import { DeclinedNote, HoldReasonLine, TatText, WORK_BOARD_CARD_CLASS, WORK_META_CLASS, WORK_TITLE_CLASS } from "../../components/workCard";
import { CATEGORY_CONFIG, formatShortDate, taskCardMeta, type CardFieldVisibility } from "./cardFields";
import { cn } from "@/lib/utils";
import { Dropdown } from "@/components/dropdown";
import { useConfirm } from "../../components";
import type { Task } from "../../api/task";

interface TaskCardProps {
  task: Task;
  assigneeNames?: string[];
  raisedByName?: string;
  departmentName?: string;
  isVerifier: boolean;
  onOpen: (task: Task, mode?: 'view' | 'edit') => void;
  index?: number;
  fields: CardFieldVisibility;
  isNewlyAssigned?: boolean;
  onMove?: (task: Task, toStatus: Task['status']) => void;
  /** Left out where the column already says it. */
  showStatus?: boolean;
}

export const TaskCard = ({ task, assigneeNames = [], raisedByName, departmentName, isVerifier, onOpen, fields, isNewlyAssigned, onMove, showStatus = false }: TaskCardProps) => {
  const deleteMutation = useDeleteTaskMutation();
  const authUser = useAuth().user;
  const canDelete = runsDelegations(authUser);
  const frontLine = !!authUser && OWN_SCOPE_ROLES.includes(authUser.role);
  const confirm = useConfirm();
  const approvers = useApprovers();
  const showVerifyActions = task.status === 'pending_approval' && canApproveTicket(approvers, taskApprovalSubject(task));
  const finished = task.status === 'done' || task.status === 'pending_approval';
  const category = CATEGORY_CONFIG[task.category];
  const meta = [
    taskCardMeta(task, fields, { assignees: assigneeNames, department: departmentName, raisedBy: raisedByName }),
    `Created ${formatShortDate(task.createdAt)}`,
  ].filter(Boolean).join(' • ');
  const tat = taskTat(task, useSharedNow()).state;

  const prefetchHandlers = usePrefetchTask(task.id);

  const remove = async () => {
    const ok = await confirm({
      title: 'Delete this delegation?',
      description: 'It is removed from the lists.',
      confirmLabel: 'Delete',
      variant: 'danger',
    });
    if (ok) deleteMutation.mutate(task.id);
  };

  return (
    <div
      data-view-part=""
      {...prefetchHandlers}
      onClick={() => onOpen(task)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(task);
        }
      }}
      role="button"
      tabIndex={0}
      className={WORK_BOARD_CARD_CLASS}
    >

      <TaskNewsChip task={task} otherwise={isNewlyAssigned && raisedByName ? `New from ${raisedByName}` : null} className="self-start" />

      <div className="flex items-start gap-2">
        <h4 data-view-key={task.id} className={cn(WORK_TITLE_CLASS, 'flex-1 pr-8')}>
          {task.title}
        </h4>
        <TaskSourceBadge aiMeta={task.aiMeta} />
      </div>

      <div className="absolute top-2 right-2 z-10" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
        <Dropdown
          title="Delegation"
          items={[
            { label: 'Open', icon: ExternalLink, onClick: () => onOpen(task) },
            ...(onMove ? taskMoves(task, frontLine, onMove) : []),
            ...(isVerifier && canDelete ? [{
              label: 'Delete', icon: Trash2, variant: 'destructive' as const, separatorBefore: true, disabled: deleteMutation.isPending, onClick: () => void remove(),
            }] : []),
          ]}
          trigger={(
            <button
              type="button"
              aria-label="Delegation actions"
              className="flex items-center justify-center size-8 pointer-coarse:size-11 rounded-lg text-text-muted hover:text-text hover:bg-surface-hover transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
            >
              <MoreHorizontal size={16} aria-hidden />
            </button>
          )}
        />
      </div>

      <span className={cn(WORK_META_CLASS, 'line-clamp-3')}>{meta}</span>

      {task.status === 'on_hold' && <HoldReasonLine reason={task.holdReason} />}
      {task.declinedAt && task.declineReason && <DeclinedNote reason={task.declineReason} by={task.decliner?.firstName} />}

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 empty:hidden">
        {fields.status && (showStatus || !!task.declinedAt) && <TaskStatusChip status={task.status} declined={!!task.declinedAt} />}
        <TaskFlowChips task={task} />
        {fields.priority && !finished && <PriorityChip meta={PRIORITY_MAP[task.priority]} />}
        <TagChips tags={task.tags} max={2} />
        {(fields.category || task.category === 'issue') && <IconChip icon={category.icon} tone={category.solid} label={category.label} />}
        {fields.dueDate && <TatText state={tat} className="ml-auto" />}
      </div>

      {showVerifyActions && (
        <div
          className="flex justify-end border-t border-border/60 pt-2"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <TaskVerifyActions task={task} compact finalApproval={isFinalApproval(approvers, taskApprovalSubject(task))} />
        </div>
      )}
    </div>
  );
};
