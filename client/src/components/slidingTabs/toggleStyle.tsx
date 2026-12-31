import { useLayoutEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { reducedMotion } from '../../lib/reducedMotion';

export const TOGGLE_TRACK = 'relative inline-flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-full bg-surface-hover/70 p-1 ring-1 ring-inset ring-border/50';

export const TOGGLE_ITEM = 'group relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-4 font-display font-semibold outline-none transition-[color,background-color,border-color,scale] duration-150 ease-out select-none touch-manipulation active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/60 disabled:cursor-not-allowed disabled:opacity-40 [-webkit-tap-highlight-color:transparent]';

export const TOGGLE_SIZE_MD = 'min-h-11 t-card sm:min-h-10';

export const TOGGLE_SIZE_SM = 'min-h-11 t-meta sm:min-h-9';

export const TOGGLE_ON = 'text-text';

export const TOGGLE_ON_SOLID = 'text-white';

export const TOGGLE_OFF = 'text-text-muted hover:text-text';

const GLIDE: KeyframeAnimationOptions = { duration: 280, easing: 'cubic-bezier(0.3, 1.1, 0.5, 1)' };
/** One pill going and the next arriving are the same step only this close together. */
const SAME_STEP_MS = 100;

/** Where the pill of each row of tabs last sat, measured from the row, so a page that moves or scrolls never moves the pill. */
const lastPlace = new WeakMap<Element, { box: DOMRect; at: number }>();

const placeIn = (row: Element, pill: Element) => {
  const at = row.getBoundingClientRect();
  const box = pill.getBoundingClientRect();
  return new DOMRect(box.x - at.x + row.scrollLeft, box.y - at.y, box.width, box.height);
};

const glidePill = (pill: HTMLElement | null) => {
  const row = pill?.parentElement?.parentElement;
  if (!pill || !row) return;
  const last = lastPlace.get(row);
  lastPlace.delete(row);
  const now = placeIn(row, pill);
  let glide: Animation | undefined;
  if (last && performance.now() - last.at < SAME_STEP_MS && last.box.width && now.width && !reducedMotion()) {
    glide = pill.animate(
      [{ transform: `translate(${last.box.x - now.x}px, ${last.box.y - now.y}px) scale(${last.box.width / now.width}, ${last.box.height / now.height})` }, { transform: 'none' }],
      GLIDE,
    );
  }
  return () => {
    lastPlace.set(row, { box: placeIn(row, pill), at: performance.now() });
    glide?.cancel();
  };
};

/** The fill behind the picked tab. It glides over from the tab it was on. Goes straight inside the tab's button. */
export const TogglePill = ({ solid = false, className }: { solid?: boolean; className?: string }) => {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => glidePill(ref.current), []);
  return (
    <span
      ref={ref}
      className={cn('absolute inset-0 origin-top-left rounded-full', solid ? 'bg-primary-700 dark:bg-primary-600' : 'bg-surface ring-1 ring-border/60', className)}
      aria-hidden="true"
    />
  );
};
