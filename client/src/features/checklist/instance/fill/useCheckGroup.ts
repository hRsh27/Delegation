import { useMemo, useState } from 'react';
import type { ChecklistInstanceItem } from '../../../../api/checklistInstances';
import { useLatestStep } from '@/lib/useUndoHistory';
import { checkGroupsOf } from './checkGroups';

/** Which list is open. `finished` is true once the last person on it is checked, so the caller can close it and offer what is left. */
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
  // A list opened with everyone already checked stays open, until someone on it is reopened.
  const complete = group?.complete ?? false;
  const [opened, setOpened] = useState({ key: picked, complete });
  if (opened.key !== picked || (opened.complete && !complete)) setOpened({ key: picked, complete });
  const finished = complete && opened.key === picked && !opened.complete;
  return { groups, group, finished, pick: setPicked };
};
