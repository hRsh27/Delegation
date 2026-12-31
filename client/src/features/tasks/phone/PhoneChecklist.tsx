import { Loader2, Trash2 } from 'lucide-react';
import { useConfirm } from '../../../components';
import type { TaskChecklist } from '../../../api/taskChecklist';
import { getChecklistProgress } from '../../../lib/checklistProgress';
import { ChecklistItemRow } from '../ChecklistItemRow';
import { useDeleteTaskChecklistMutation } from '../hook';

interface PhoneChecklistProps {
  checklist: TaskChecklist;
  taskId: string;
  /** May reopen a finished item. */
  isAdmin: boolean;
  canDelete: boolean;
  currentUserId?: string;
  workerIds: string[];
}

/** One checklist as plain rows. Tapping a row opens its remark and photos. */
export const PhoneChecklist = ({ checklist, taskId, isAdmin, canDelete, currentUserId, workerIds }: PhoneChecklistProps) => {
  const { doneItems, totalItems } = getChecklistProgress([checklist]);
  const canWork = (assigneeId: string | null | undefined) => isAdmin || (!!currentUserId && (assigneeId ? assigneeId === currentUserId : workerIds.includes(currentUserId)));
  const remove = useDeleteTaskChecklistMutation(taskId);
  const confirm = useConfirm();
  const askDelete = async () => {
    const ok = await confirm({
      title: 'Delete this checklist?',
      description: 'Its items and any photos on them will be removed.',
      confirmLabel: 'Delete',
      cancelLabel: 'Keep it',
      variant: 'danger',
    });
    if (ok) remove.mutate(checklist.id);
  };

  return (
    <section aria-label={checklist.title} className="bg-surface pl-4">
      <div className="flex min-h-11 items-center gap-2 pr-4">
        <h3 className="min-w-0 flex-1 py-2 break-words t-card font-display font-bold text-text">{checklist.title}</h3>
        <span className="shrink-0 t-meta font-display tabular-nums text-text-muted">{doneItems} of {totalItems}</span>
        {canDelete && (
          <button
            type="button"
            onClick={() => void askDelete()}
            disabled={remove.isPending}
            aria-label="Delete checklist"
            className="-mr-3 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-light outline-none active:text-danger focus-visible:ring-2 focus-visible:ring-danger/30 disabled:opacity-50"
          >
            {remove.isPending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Trash2 size={16} aria-hidden="true" />}
          </button>
        )}
      </div>
      {checklist.items.some((item) => !item.isDone && canWork(item.assigneeId)) && (
        <p className="pr-4 pb-2.5 t-meta text-text-muted">Finish each one, or add a remark why not, before marking completed.</p>
      )}
      {totalItems === 0 && <p className="border-t border-border/50 py-3 t-meta text-text-muted">No items in this checklist yet.</p>}
      {checklist.items.map((item) => (
        <ChecklistItemRow
          key={item.id}
          asRow
          item={item}
          taskId={taskId}
          isAdmin={isAdmin}
          canWork={canWork(item.assigneeId)}
        />
      ))}
    </section>
  );
};
