import { useEffect, useLayoutEffect, useRef } from 'react';
import { lifelessCopy } from './useExitGhost';

/** Rows and cards are found on their own. Mark anything else that should move, such as a heading, with `data-view-part`, and what holds rows with `data-view-part="frame"`. */
const WHOLE_PART = '[data-view-part]:not([data-view-part="frame"]), tr, li, article';
const PART = `${WHOLE_PART}, [data-view-part="frame"]`;
/** Mark what both views show, such as a title, with the same `data-view-key`. */
const KEY = '[data-view-key]';

const SWEEP_MS = 260;
const ARRIVE_MS = 180;
const ARRIVE_LAG_MS = 24;
const ACROSS_MS = 30;
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
/** Titles that line up this closely between the views slide to their new place; further apart they would cross each other. */
const NEAR_PX = 96;

/** Over anything the views stack on their own, such as a table's fixed heading. The stage keeps it from covering the rest of the page. */
const ON_TOP = '40';

const PINNED = { position: 'absolute', margin: '0', pointerEvents: 'none' } as const;

/** Three times as tall as what it covers, so moving it down hides the old view from the top with a soft edge. */
const SWEEP_MASK = { maskImage: 'linear-gradient(to bottom, transparent 45%, #000 55%)', maskSize: '100% 300%', maskRepeat: 'no-repeat' } as const;

/** The soft edge starts just above the view and ends just below the screen. */
const SWEEP_FRAMES = [{ maskPosition: '0 85%' }, { maskPosition: '0 15%' }];
/** When the soft edge crosses a height, from 0 at the top of the view to 1 at the bottom of the screen. */
const sweptAt = (height: number) => (SWEEP_MS * (height + 0.2)) / 1.4;

/** What moves as one piece. What is inside a card or a row moves with it. */
const partsOf = (view: HTMLElement) => [...view.querySelectorAll<HTMLElement>(PART)].filter((el) => {
  const outer = el.parentElement?.closest(WHOLE_PART);
  return !outer || outer === view || !view.contains(outer);
});

const keyed = (view: HTMLElement) => [...view.querySelectorAll<HTMLElement>(KEY)];
const onScreen = (box: DOMRect) => box.height > 0 && box.bottom > 0 && box.top < window.innerHeight;

interface Scrolled { el: Element; top: number; left: number }
interface LeavingView { copy: HTMLElement; box: DOMRect; places: Map<string, DOMRect>; scrolled: Scrolled[] }

/** A copy of the view as it looks now. Rows far off the screen are left out, so a long list stays quick to draw. */
const copyView = (view: HTMLElement): LeavingView => {
  const copy = lifelessCopy(view);
  copy.dataset.viewCopy = '';
  const copied = copy.querySelectorAll('*');
  const scrolled = [...view.querySelectorAll('*')].flatMap((el, i) => (el.scrollTop || el.scrollLeft ? [{ el: copied[i], top: el.scrollTop, left: el.scrollLeft }] : []));

  // Columns take their width from every row, so they are fixed before any row goes.
  const headings = copy.querySelectorAll('th');
  view.querySelectorAll('th').forEach((th, i) => { headings[i].style.width = `${th.getBoundingClientRect().width}px`; });
  copy.querySelectorAll('table').forEach((table) => { table.style.tableLayout = 'fixed'; });

  const parts = partsOf(copy);
  partsOf(view).forEach((el, i) => {
    const at = el.getBoundingClientRect();
    if (at.top > window.innerHeight * 2) parts[i].remove();
    else if (at.bottom < -window.innerHeight) Object.assign(parts[i].style, { height: `${at.height}px`, contentVisibility: 'hidden' });
  });

  // A title kept hidden for another screen size has no place to slide from.
  const places = new Map(keyed(view).map((el) => [el.dataset.viewKey!, el.getBoundingClientRect()] as const).filter(([, at]) => at.height > 0));
  return { copy, box: view.getBoundingClientRect(), places, scrolled };
};

/**
 * Changes a list from one layout to another as one motion: the old layout is swept away from the top, the new one fills in
 * right behind it, and a title that both show slides to its new place. The page around it never moves.
 * Only what is on screen is animated.
 */
export const useViewSwap = <V extends string, T extends HTMLElement = HTMLDivElement>(view: V, onChange: (next: V) => void) => {
  const stageRef = useRef<T>(null);
  const leaving = useRef<LeavingView | null>(null);
  const settle = useRef<(() => void) | null>(null);
  // A remembered layout is put back as the page opens: that is not a change to show.
  const opened = useRef(false);
  useEffect(() => {
    opened.current = true;
    return () => { opened.current = false; };
  }, []);

  const swapView = (next: V) => {
    const stage = stageRef.current;
    settle.current?.();
    if (next !== view && opened.current && stage && partsOf(stage).length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      leaving.current = copyView(stage);
    }
    onChange(next);
  };

  useLayoutEffect(() => {
    const old = leaving.current;
    const stage = stageRef.current;
    leaving.current = null;
    if (!old || !stage) return;

    // Rows do not also play their first-load rise.
    stage.querySelectorAll('.load-in').forEach((list) => list.classList.remove('load-in'));
    const arriving = partsOf(stage);
    const shared = keyed(stage);

    // On the page before anything is measured, so the browser lays the page out once and not twice.
    const cover = document.createElement('div');
    const titles = document.createElement('div');
    const layers = [cover, titles];
    layers.forEach((layer) => {
      layer.setAttribute('aria-hidden', 'true');
      Object.assign(layer.style, PINNED, { left: '0', top: '0', width: '100%', zIndex: ON_TOP });
    });
    Object.assign(cover.style, SWEEP_MASK, { height: '0', overflow: 'clip' });
    // Solid, so nothing of the new view shows between the old rows before the sweep gets there.
    Object.assign(old.copy.style, PINNED, { left: '0', width: '100%', background: 'var(--color-background)' });
    cover.append(old.copy);
    stage.append(cover, titles);
    stage.style.isolation = 'isolate';

    const box = stage.getBoundingClientRect();
    // A shorter view can pull a scrolled page up: the old view moves with it, or it would slide across the toolbar.
    const pulled = box.top - old.box.top;
    const top = Math.max(0, box.top);
    const room = Math.max(1, window.innerHeight - top);
    const running: Animation[] = [];
    const play = (el: HTMLElement, frames: Keyframe[], timing: KeyframeAnimationOptions) => { running.push(el.animate(frames, timing)); };

    const pairs = shared.flatMap((el) => {
      const was = old.places.get(el.dataset.viewKey!);
      const from = was && new DOMRect(was.x, was.y + pulled, was.width, was.height);
      const to = el.getBoundingClientRect();
      return from && onScreen(from) && onScreen(to) ? [{ el, from, to, across: from.left - to.left }] : [];
    });
    const linedUp = pairs.every(({ across }) => Math.abs(across) < NEAR_PX);
    const sliding = linedUp ? pairs : pairs.filter(({ across }) => Math.abs(across) < 1);
    const slid = new Set(sliding.map(({ el }) => el));
    const slidKeys = new Set(sliding.map(({ el }) => el.dataset.viewKey!));

    let end = SWEEP_MS;
    /** Nothing moves into a place until the old view has cleared it. */
    const clearedAt = (at: DOMRect) => sweptAt(Math.max(0, (at.top - top) / room)) + ARRIVE_LAG_MS;
    for (const part of arriving) {
      const at = part.getBoundingClientRect();
      if (slid.has(part) || !onScreen(at)) continue;
      const across = Math.max(0, (at.left - box.left) / box.width);
      const delay = clearedAt(at) + across * ACROSS_MS;
      end = Math.max(end, delay + ARRIVE_MS);
      const from = part.dataset.viewPart === 'frame' ? { opacity: 0 } : { opacity: 0, transform: 'translateY(10px)' };
      play(part, [from, { opacity: 1, transform: 'none' }], { duration: ARRIVE_MS, delay, easing: EASE_OUT, fill: 'backwards' });
    }

    Object.assign(cover.style, { top: `${top - box.top}px`, height: `${room}px` });
    old.copy.style.top = `${box.top - top}px`;
    keyed(old.copy).forEach((el) => { if (slidKeys.has(el.dataset.viewKey!)) el.style.visibility = 'hidden'; });
    play(cover, SWEEP_FRAMES, { duration: SWEEP_MS, fill: 'forwards' });

    for (const { el, from, to } of sliding) {
      const title = lifelessCopy(el);
      Object.assign(title.style, PINNED, { left: `${to.left - box.left}px`, top: `${to.top - box.top}px`, width: `${to.width}px`, height: `${to.height}px` });
      titles.append(title);
      play(title, [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: 'none' }], { duration: ARRIVE_MS, delay: clearedAt(to), easing: EASE_OUT, fill: 'both' });
      play(el, [{ opacity: 0 }, { opacity: 0 }], { duration: end, fill: 'forwards' });
    }
    old.scrolled.forEach((part) => part.el.scrollTo(part.left, part.top));

    const done = () => {
      window.clearTimeout(timer);
      running.forEach((motion) => motion.cancel());
      layers.forEach((layer) => layer.remove());
      stage.style.isolation = '';
      settle.current = null;
    };
    const timer = window.setTimeout(done, end);
    settle.current = done;
    return done;
  }, [view]);

  return { stageRef, swapView };
};
