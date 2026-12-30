import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useSetChecklistInstanceItemDoneMutation } from '../hook';
import { NO_EDITS, ReviewEditsContext, sameAnswer, snapshotOf, type AnswerSnapshot, type ReviewEdits } from './reviewEdits';
import type { ChecklistInstanceItem } from '../../../api/checklistInstances';

interface ReviewEditsProviderProps {
  instanceId: string;
  items: readonly ChecklistInstanceItem[];
  /** A reviewer changing answers while they review. */
  enabled: boolean;
  canUnanswer: boolean;
  children: ReactNode;
}

/** Remembers each answer as the reviewer found it, so one tap puts it back. Undo and Redo live in lib/undoRedo. */
export const ReviewEditsProvider = ({ instanceId, items, enabled, canUnanswer, children }: ReviewEditsProviderProps) => {
  const { mutate, isPending } = useSetChecklistInstanceItemDoneMutation(instanceId);
  const originals = useRef(new Map<string, AnswerSnapshot>());

  useEffect(() => {
    if (!enabled) return;
    for (const item of items) if (!originals.current.has(item.id)) originals.current.set(item.id, snapshotOf(item));
  }, [enabled, items]);

  const original = useCallback((item: ChecklistInstanceItem): AnswerSnapshot | null => {
    const first = originals.current.get(item.id);
    if (!first || !(canUnanswer || first.isDone)) return null;
    return sameAnswer(first, snapshotOf(item)) ? null : first;
  }, [canUnanswer]);

  const reset = useCallback((item: ChecklistInstanceItem) => {
    const first = originals.current.get(item.id);
    if (!first) return;
    mutate({
      itemId: first.itemId,
      isDone: first.isDone,
      booleanAnswer: first.booleanAnswer ?? undefined,
      conditionalReasonValue: first.conditionalReasonValue ?? '',
      notApplicable: first.isNotApplicable || undefined,
      remarks: first.remarks,
    });
  }, [mutate]);

  const value = useMemo<ReviewEdits>(
    () => (enabled ? { reviewing: true, original, reset, saving: isPending } : NO_EDITS),
    [enabled, original, reset, isPending],
  );

  return <ReviewEditsContext.Provider value={value}>{children}</ReviewEditsContext.Provider>;
};
