import { History } from 'lucide-react';
import { EmptyState, InlineError, Modal, Skeleton } from '../../../components';
import { useChecklistItemHistoryQuery } from '../hook';
import { formatDateTime } from '../checklistDisplay';
import type { ChecklistInstanceItem } from '../../../api/checklistInstances';

interface RunActivityDialogProps {
  open: boolean;
  onClose: () => void;
  instanceId: string;
  items: readonly ChecklistInstanceItem[];
}

/** Who changed what on this run, newest first. Admins and process coordinators only (the server enforces it too). */
export const RunActivityDialog = ({ open, onClose, instanceId, items }: RunActivityDialogProps) => {
  const history = useChecklistItemHistoryQuery(instanceId, open);
  const labelOf = new Map(items.map((item) => [item.id, item.label]));
  const events = [...(history.data ?? [])].reverse();

  return (
    <Modal hideDescriptionOnPhone
      open={open}
      onClose={onClose}
      size="lg"
      title="Activity"
      description="Every answer, N/A and undo on this checklist, and who did it. Only admins and PCs see this."
      icon={<History size={18} aria-hidden />}
      bodyClassName="flex flex-col gap-3"
    >
      {history.isPending ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {[0, 1, 2, 3].map((n) => <Skeleton key={n} className="h-14 w-full rounded-xl" />)}
        </div>
      ) : history.isError ? (
        <InlineError message="Couldn't load the activity." onRetry={() => void history.refetch()} />
      ) : events.length === 0 ? (
        <EmptyState icon={History} size="compact" title="Nothing changed yet" description="Answers and changes show up here as people fill it in." />
      ) : (
        <ol className="flex flex-col divide-y divide-border/60">
          {events.map((event) => (
            <li key={event.id} className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0">
              <p className="t-card font-display font-semibold text-text break-words">{event.summary}</p>
              <p className="t-meta text-text-secondary break-words line-clamp-2">
                {event.itemId ? labelOf.get(event.itemId) ?? 'A question no longer on this checklist' : 'Whole checklist'}
              </p>
              <p className="t-meta text-text-muted">
                {event.actorName} · <time dateTime={event.at}>{formatDateTime(event.at)}</time>
              </p>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
};
