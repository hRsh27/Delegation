import { useLayoutEffect, useRef, type RefObject } from 'react';
import { reducedMotion } from './reducedMotion';

const TRAVEL_PX = 24;
const SLIDE: KeyframeAnimationOptions = { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };

/** Slides and fades what `ref` holds each time the picked tab changes: from the right going forward, from the left going back. Nothing is mounted again. */
export const useTabSlide = (ref: RefObject<HTMLElement | null>, index: number) => {
  const shown = useRef(index);
  useLayoutEffect(() => {
    const from = index > shown.current ? TRAVEL_PX : -TRAVEL_PX;
    if (index === shown.current) return;
    shown.current = index;
    if (reducedMotion()) return;
    ref.current?.animate?.([{ opacity: 0, transform: `translateX(${from}px)` }, { opacity: 1, transform: 'none' }], SLIDE);
  }, [ref, index]);
};
