import { useEffect, useRef, type RefObject } from 'react';
import { backMemory } from './backMemory';
import { useBackSlot } from './useKeptOnBack';

const PEEK_PX = 24;

interface KeptScroll {
  resetKey: string;
  left: number;
}

/**
 * Opens a wide day grid with today in view, clear of any total columns pinned over its right edge. Mark today's header
 * with `data-today="true"` and each pinned header with `data-pinned`. When Back returns to the page, the grid is where
 * it was left instead.
 */
export const useScrollToToday = (ref: RefObject<HTMLElement | null>, resetKey: string) => {
  const slot = useBackSlot('day-grid');
  const back = useRef({ slot, scroll: backMemory.get<KeptScroll>(slot) });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { scroll } = back.current;
    if (scroll?.resetKey === resetKey) {
      el.scrollLeft = scroll.left;
      return;
    }
    const today = el.querySelector<HTMLElement>('[data-today="true"]');
    if (!today) {
      el.scrollLeft = 0;
      return;
    }
    // A pinned column only covers the days where it is actually stuck: phones let it scroll away with the rest.
    const covered = [...el.querySelectorAll<HTMLElement>('[data-pinned]')]
      .reduce((sum, th) => (getComputedStyle(th).right === 'auto' ? sum : sum + th.offsetWidth), 0);
    el.scrollLeft = Math.max(0, today.offsetLeft + today.offsetWidth + (covered ? 0 : PEEK_PX) - (el.clientWidth - covered));
  }, [ref, resetKey]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Another period or filter since: what was left behind no longer applies.
    if (back.current.slot !== slot) back.current = { slot, scroll: undefined };
    const keep = () => backMemory.set(slot, { resetKey, left: el.scrollLeft } satisfies KeptScroll);
    keep();
    el.addEventListener('scroll', keep, { passive: true });
    return () => el.removeEventListener('scroll', keep);
  }, [ref, slot, resetKey]);
};
