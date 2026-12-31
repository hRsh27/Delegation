import { useLayoutEffect, type RefObject } from 'react';

const FINE_POINTER = '(pointer: fine)';
/** The narrowest a day gets, with room for its ring. */
const MIN_DAY = { mouse: 32, touch: 36 };

/**
 * Sets `--day`, the width of one day, so that whole days fill the room between the columns pinned at both ends and no
 * ring is cut in half beside them. A phone pins only the names, and lets its days run off the edge instead.
 */
export const useWholeDays = (ref: RefObject<HTMLElement | null>, dayCount: number) => {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || dayCount === 0) return;
    const fit = () => {
      const pinned = [...el.querySelectorAll<HTMLElement>('thead [data-pinned]')];
      if (pinned.length === 0 || getComputedStyle(pinned[0]).right === 'auto') {
        el.style.removeProperty('--day');
        return;
      }
      const names = el.querySelector<HTMLElement>('thead th')?.offsetWidth ?? 0;
      const room = el.clientWidth - names - pinned.reduce((sum, th) => sum + th.offsetWidth, 0);
      const least = window.matchMedia(FINE_POINTER).matches ? MIN_DAY.mouse : MIN_DAY.touch;
      const shown = Math.min(dayCount, Math.max(1, Math.floor(room / least)));
      const wasAtEnd = el.scrollLeft > 0 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
      el.style.setProperty('--day', `${Math.max(least, room / shown)}px`);
      if (wasAtEnd) el.scrollLeft = el.scrollWidth;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref, dayCount]);
};
