import { useState } from 'react';
import { Trash2, Loader2, ChevronDown, ChevronRight } from 'lucide-react';
import { runsDelegations } from './taskPermissions';
import { useDeleteTaskChecklistMutation } from './hook';
import type { TaskChecklist } from '../../api/taskChecklist';
import { TaskChecklistItemRow } from './TaskChecklistItemRow';
import { useConfirm, BarFill, RollingCount, Collapse } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { CARD_INSET_CLASS } from '@/components/card';
import { cn } from '@/lib/utils';

export const ChecklistBlock = ({
  checklist, taskId, isAdmin, currentUserId, workerIds = [],
}: {
  checklist:      TaskChecklist;
  taskId:         string;
  isAdmin:        boolean;
  currentUserId?: string;
  workerIds?: string[];
}) => {
  const [open, setOpen] = useState(true);
  const deleteChecklist = useDeleteTaskChecklistMutation(taskId);
  const canDelete = runsDelegations(useAuth().user);
  const confirm = useConfirm();
  const askDelete = async () => {
    const ok = await confirm({
      title: 'Delete this checklist?',
      description: 'Its items and any photos on them will be removed.',
      confirmLabel: 'Delete',
      cancelLabel: 'Keep it',
      variant: 'danger',
    });
    if (ok) deleteChecklist.mutate(checklist.id);
  };
  const doneCount = checklist.items.filter(i => i.isDone).length;
  const progress = checklist.items.length ? (doneCount / checklist.items.length) * 100 : 0;
  const isComplete = progress === 100;

  const toggle = () => setOpen(v => !v);
  const onToggleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  };

  return (
    <div data-tally-scope="" className={`rounded-xl border transition-colors duration-200 overflow-hidden ${
      isComplete ? 'bg-surface-hover/40 border-border/60' : 'bg-surface border-border'
    }`}>
      <div
        className={`group flex items-center justify-between gap-3 px-3 sm:px-3.5 py-2.5 cursor-pointer transition-colors hover:bg-surface-hover/60 outline-none focus-visible:ring-2 focus-visible:ring-primary-500/30 focus-visible:ring-inset ${open ? 'border-b border-border/60' : ''}`}
        onClick={toggle}
        onKeyDown={onToggleKeyDown}
        role="button"
        tabIndex={0}
        aria-expanded={open}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="p-1 rounded-md bg-surface border border-border text-text-muted group-hover:text-text-secondary group-hover:border-border-hover transition-colors shrink-0">
            {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </div>
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <h4 className={`t-card font-display font-semibold line-clamp-2 break-words leading-snug transition-colors ${
              isComplete ? 'text-text-muted' : 'text-text'
            }`}>
              {checklist.title}
            </h4>
            <div className="flex items-center gap-2 max-w-[240px]">
              <div className="h-1.5 flex-1 bg-surface-hover rounded-full overflow-hidden">
                <BarFill percent={progress} className={isComplete ? 'bg-primary-500' : 'bg-info'} />
              </div>
              <span data-tally="" className={`t-meta font-bold min-w-8 shrink-0 ${
                isComplete ? 'text-primary-700 dark:text-primary-300' : 'text-text-muted'
              }`}>
                <RollingCount value={doneCount} />/{checklist.items.length}
              </span>
            </div>
          </div>
        </div>

        {canDelete && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); void askDelete(); }}
            disabled={deleteChecklist.isPending}
            className="flex items-center justify-center size-8 pointer-coarse:size-10 text-text-light hover:text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-danger/30"
            title="Delete checklist"
            aria-label="Delete checklist"
          >
            {deleteChecklist.isPending ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
          </button>
        )}
      </div>

      <Collapse open={open}>
        <div className="flex flex-col gap-3 sm:gap-4 p-3 sm:p-4 bg-surface-hover/30">
          {checklist.items.length === 0 && (
            <div className={cn(CARD_INSET_CLASS, 'p-6 sm:p-8 t-meta text-center font-display font-medium text-text-muted')}>
              No items in this checklist yet.
            </div>
          )}
          {checklist.items.map(item => (
            <TaskChecklistItemRow
              key={item.id}
              item={item}
              taskId={taskId}
              isAdmin={isAdmin}
              canWork={isAdmin || (!!currentUserId && (item.assigneeId ? item.assigneeId === currentUserId : workerIds.includes(currentUserId)))}
            />
          ))}
        </div>
      </Collapse>
    </div>
  );
};
