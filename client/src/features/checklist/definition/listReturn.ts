import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useLocation, useNavigationType } from 'react-router';

const LIST_PATH = '/admin/scheduled-checklists';
const FOUND_MS = 1200;

/** How the list was left: its filters, and the checklist that was opened from it. */
let filters = '';
let openedId: string | null = null;

/** The list as it was left, at this checklist. */
export const listPathAt = (id?: string): string => `${LIST_PATH}${filters}${id ? `#${id}` : ''}`;

/** For a page about one checklist: stepping back from it brings the list to that checklist. */
export const useRememberOpened = (id: string | undefined) => {
  useEffect(() => { if (id) openedId = id; }, [id]);
};

/** Brings the list back to the checklist that was opened, and marks it for a moment. `ready` once the rows are drawn. */
export const useReturnToOpened = (listRef: RefObject<HTMLElement | null>, ready: boolean) => {
  const { hash, search } = useLocation();
  const steppedBack = useNavigationType() === 'POP';
  const [target] = useState(() => hash.slice(1) || (steppedBack ? openedId : null));
  const done = useRef(false);

  useEffect(() => { filters = search; }, [search]);

  useLayoutEffect(() => {
    if (!target || !ready || done.current) return;
    done.current = true;
    openedId = null;
    const names = listRef.current?.querySelectorAll<HTMLElement>(`[data-view-key="${CSS.escape(target)}"]`) ?? [];
    // The list and the table are both in the page. Only one of them is shown.
    const row = [...names].find((name) => name.getClientRects().length > 0)?.closest<HTMLElement>('li, tr');
    if (!row) return;
    row.scrollIntoView({ block: 'center' });
    row.animate([{ outline: '2px solid var(--color-primary-500)' }, { outline: '2px solid transparent' }], { duration: FOUND_MS, easing: 'ease-in' });
  }, [target, ready, listRef]);
};
