import { isTogglingRail } from '../../lib/railGlide';

const GLIDE: KeyframeAnimationOptions = { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
/** One mark going and the next arriving are the same step only this close together. */
const SAME_STEP_MS = 100;

/** Where the side menu and the phone drawer last had their mark. Kept by place, since moving to some pages builds the menu anew. */
const lastPlace = new Map<'rail' | 'drawer', { box: DOMRect; at: number }>();

/** Moves a new mark over from where the last one was, and remembers its own place for the next. */
export const slideMarker = (mark: HTMLElement | null) => {
  const aside = mark?.closest('aside');
  // The menu that this screen size does not show has no size.
  if (!mark || !aside?.offsetWidth) return;
  const menu = aside.closest('[data-rail]') ? 'rail' : 'drawer';

  const last = lastPlace.get(menu);
  lastPlace.delete(menu);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (last && performance.now() - last.at < SAME_STEP_MS && !calm && !isTogglingRail()) {
    const { left, top, width, height } = mark.getBoundingClientRect();
    const { box } = last;
    if (width && box.width) {
      const glide = mark.animate(
        [{ transform: `translate(${box.left - left}px, ${box.top - top}px) scale(${box.width / width}, ${box.height / height})` }, { transform: 'none' }],
        GLIDE,
      );
      // Wait at the old spot until the new page is on screen, or a heavy one would swallow the move.
      glide.pause();
      requestAnimationFrame(() => requestAnimationFrame(() => glide.play()));
    }
  }
  return () => { lastPlace.set(menu, { box: mark.getBoundingClientRect(), at: performance.now() }); };
};
