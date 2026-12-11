import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSetChecklistInstanceItemDoneMutation } from '../hook';
import { NO_EDITS, ReviewEditsContext, sameAnswer, snapshotOf, type AnswerSnapshot, type ReviewEdits } from './reviewEdits';
import type { ChecklistInstanceItem } from '../../../api/checklistInstances';

const UNDO_DEPTH = 20;

interface ReviewEditsProviderProps {
  instanceId: string;
  items: readonly ChecklistInstanceItem[];
  /** A reviewer changing answers while they review. */
  enabled: boolean;
  canUnanswer: boolean;
  /** The person filling the run, before they submit: Undo only, no "put back the original" prompts. */
  filling?: boolean;
  children: ReactNode;
}

export const ReviewEditsProvider = ({ instanceId, items, enabled: reviewing, canUnanswer, filling = false, children }: ReviewEditsProviderProps) => {
  const enabled = reviewing || filling;
  const { mutate, isPending } = useSetChecklistInstanceItemDoneMutation(instanceId);
  const [stack, setStack] = useState<AnswerSnapshot[]>([]);
  // Submitting (or the review ending) closes editing; a later take-back starts with a fresh Undo history.
  const [wasEnabled, setWasEnabled] = useState(enabled);
  if (wasEnabled !== enabled) {
    setWasEnabled(enabled);
    if (!enabled) setStack([]);
  }
  const originals = useRef(new Map<string, AnswerSnapshot>());

  useEffect(() => {
    if (!enabled) return;
    for (const item of items) if (!originals.current.has(item.id)) originals.current.set(item.id, snapshotOf(item));
  }, [enabled, items]);

  const restorable = useCallback((snap: AnswerSnapshot) => canUnanswer || snap.isDone, [canUnanswer]);

  const apply = useCallback((snap: AnswerSnapshot) => {
    mutate({
      itemId: snap.itemId,
      isDone: snap.isDone,
      booleanAnswer: snap.booleanAnswer ?? undefined,
      conditionalReasonValue: snap.conditionalReasonValue ?? '',
      notApplicable: snap.isNotApplicable || undefined,
      remarks: snap.remarks,
    });
  }, [mutate]);

  const record = useCallback((item: ChecklistInstanceItem) => {
    if (!enabled) return;
    const snap = snapshotOf(item);
    if (!restorable(snap)) return;
    setStack((prev) => [...prev.slice(1 - UNDO_DEPTH), snap]);
  }, [enabled, restorable]);

  const undo = useCallback(() => {
    setStack((prev) => {
      const snap = prev[prev.length - 1];
      if (snap) apply(snap);
      return prev.slice(0, -1);
    });
  }, [apply]);

  const original = useCallback((item: ChecklistInstanceItem): AnswerSnapshot | null => {
    if (!reviewing) return null;
    const first = originals.current.get(item.id);
    if (!first || !restorable(first)) return null;
    return sameAnswer(first, snapshotOf(item)) ? null : first;
  }, [reviewing, restorable]);

  const reset = useCallback((item: ChecklistInstanceItem) => {
    const first = originals.current.get(item.id);
    if (!first) return;
    record(item);
    apply(first);
  }, [apply, record]);

  const value = useMemo<ReviewEdits>(
    () => (enabled
      ? { reviewing, record, undoable: stack[stack.length - 1] ?? null, undo, original, reset, saving: isPending }
      : NO_EDITS),
    [enabled, reviewing, record, stack, undo, original, reset, isPending],
  );

  return <ReviewEditsContext.Provider value={value}>{children}</ReviewEditsContext.Provider>;
};
