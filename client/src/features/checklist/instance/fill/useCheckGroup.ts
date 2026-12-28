import { useMemo, useState } from 'react';
import type { ChecklistInstanceItem } from '../../../../api/checklistInstances';
import { useLatestStep } from '@/lib/useUndoHistory';
import { checkGroupsOf } from './checkGroups';

/** Which list is open. Once everyone on it is checked it closes, so the choice comes back with what is left. */
export const useCheckGroup = (items: readonly ChecklistInstanceItem[], openItemId: string | null) => {
  const groups = useMemo(() => checkGroupsOf(items), [items]);
  const [picked, setPicked] = useState<string | null>(null);
  const [linkUsed, setLinkUsed] = useState(false);
  if (!linkUsed && openItemId && groups.length) {
    setLinkUsed(true);
    setPicked(groups.find((g) => g.itemId === openItemId)?.key ?? null);
  }
  // Undo and Redo open the list of the person they changed.
  const step = useLatestStep();
  const [seenStep, setSeenStep] = useState(step);
  if (step !== seenStep) {
    setSeenStep(step);
    const partId = step?.partId;
    const changed = partId ? groups.find((g) => g.personIds.has(partId)) : undefined;
    if (changed) setPicked(changed.key);
  }
  const group = groups.find((g) => g.key === picked) ?? null;
  const [seen, setSeen] = useState({ key: picked, complete: group?.complete ?? false });
  const complete = group?.complete ?? false;
  if (seen.key !== picked || seen.complete !== complete) {
    setSeen({ key: picked, complete });
    if (seen.key === picked && complete) setPicked(null);
  }
  return { groups, group, pick: setPicked };
};
