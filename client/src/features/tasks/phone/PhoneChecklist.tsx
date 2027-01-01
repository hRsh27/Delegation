import type { ReactNode } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { useConfirm } from '../../../components';
import { getChecklistProgress } from '../../../lib/checklistProgress';

interface PhoneChecklistProps<T> {
  title: string;
  items: readonly T[];
  canWork: (item: T) => boolean;
  /** Left out for people who may not delete it. */
  onDelete?: () => void;
  isDeleting?: boolean;
  renderItem: (item: T, canWork: boolean) => ReactNode;
}

/** One checklist as plain rows. Tapping a row opens its remark and photos. */
export const PhoneChecklist = <T extends { id: string; isDone: boolean }>({ title, items, canWork, onDelete, isDeleting = false, renderItem }: PhoneChecklistProps<T>) => {
  const { doneItems, totalItems } = getChecklistProgress([{ items: [...items] }]);
  const confirm = useConfirm();
  const askDelete = async () => {
    const ok = await confirm({
      title: 'Delete this checklist?',
      description: 'Its items and any photos on them will be removed.',
      confirmLabel: 'Delete',
      cancelLabel: 'Keep it',
      variant: 'danger',
      plain: true,
    });
    if (ok) onDelete?.();
  };

  return (
    <section aria-label={title} className="bg-surface pl-4">
      <div className="flex min-h-11 items-center gap-2 pr-4">
        <h3 className="min-w-0 flex-1 py-2 break-words t-card font-display font-bold text-text">{title}</h3>
        <span className="shrink-0 t-meta font-display tabular-nums text-text-muted">{doneItems} of {totalItems}</span>
        {onDelete && (
          <button
            type="button"
            onClick={() => void askDelete()}
            disabled={isDeleting}
            aria-label="Delete checklist"
            className="-mr-3 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-light outline-none active:text-danger focus-visible:ring-2 focus-visible:ring-danger/30 disabled:opacity-50"
          >
            {isDeleting ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Trash2 size={16} aria-hidden="true" />}
          </button>
        )}
      </div>
      {items.some((item) => !item.isDone && canWork(item)) && (
        <p className="pr-4 pb-2.5 t-meta text-text-muted">Finish each one, or add a remark why not, before marking completed.</p>
      )}
      {totalItems === 0 && <p className="border-t border-border/50 py-3 t-meta text-text-muted">No items in this checklist yet.</p>}
      {items.map((item) => renderItem(item, canWork(item)))}
    </section>
  );
};
