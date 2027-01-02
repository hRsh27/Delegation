import { useLayoutEffect, type RefObject } from 'react';
import { backMemory } from './backMemory';
import { useBackSlot } from './useKeptOnBack';

/** How long a page may take to grow back to the height it was left at. */
const GIVE_UP_MS = 4000;
const TAKEN_OVER = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/** When Back returns to a page, its scroller is where it was left. It waits for a page that is still loading, unless the person scrolls first. */
export const useScrollOnBack = (ref: RefObject<HTMLElement | null>) => {
  const slot = useBackSlot('page-scroll');

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const target = backMemory.get<number>(slot) ?? 0;
    const keep = () => backMemory.set(slot, el.scrollTop);
    el.addEventListener('scroll', keep, { passive: true });
    const stopKeeping = () => el.removeEventListener('scroll', keep);
    if (target === 0) {
      keep();
      return stopKeeping;
    }

    const grows = new ResizeObserver(() => place());
    const stop = () => {
      grows.disconnect();
      clearTimeout(timer);
      TAKEN_OVER.forEach((type) => el.removeEventListener(type, stop));
    };
    const place = () => {
      el.scrollTop = target;
      if (Math.abs(el.scrollTop - target) <= 1) stop();
    };
    const timer = setTimeout(stop, GIVE_UP_MS);
    TAKEN_OVER.forEach((type) => el.addEventListener(type, stop, { passive: true }));
    if (el.firstElementChild) grows.observe(el.firstElementChild);
    place();
    return () => {
      stop();
      stopKeeping();
    };
  }, [ref, slot]);
};
