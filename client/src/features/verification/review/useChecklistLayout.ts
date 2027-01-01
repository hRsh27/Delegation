import { useCallback, useState } from 'react';

export type ChecklistLayout = 'list' | 'table';

const KEY = 'view:approval-checklists';

const saved = (): ChecklistLayout => {
  try { return window.localStorage.getItem(KEY) === 'table' ? 'table' : 'list'; } catch { return 'list'; }
};

/** How the checklists were laid out last time on this device. */
export const useChecklistLayout = (): [ChecklistLayout, (layout: ChecklistLayout) => void] => {
  const [layout, setLayout] = useState(saved);
  const pick = useCallback((next: ChecklistLayout) => {
    setLayout(next);
    try { window.localStorage.setItem(KEY, next); } catch { /* A private window keeps it until the page closes. */ }
  }, []);
  return [layout, pick];
};
