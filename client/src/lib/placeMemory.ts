import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { useLocation, useNavigationType, type createBrowserRouter } from 'react-router';

type Router = ReturnType<typeof createBrowserRouter>;

interface Place {
  /** Unset until the page is left. */
  top?: number;
  kept: Map<string, unknown>;
}

const MAX_PLACES = 100;
const HOLD_MS = 10_000;
const USER_MOVES = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/** How each step in the browser's history was left, by its location key. */
const places = new Map<string, Place>();
let scroller: HTMLElement | null = null;
/** Where a page that is still filling in is being brought back to. */
let heldTop: number | null = null;

const placeAt = (key: string): Place => {
  const known = places.get(key);
  if (known) return known;
  const place: Place = { kept: new Map() };
  places.set(key, place);
  if (places.size > MAX_PLACES) places.delete(places.keys().next().value!);
  return place;
};

/** Notes where a page was left, just before the next one is drawn. */
export const trackPlaces = (router: Router) => {
  let { key, pathname } = router.state.location;
  router.subscribe(({ location, historyAction }) => {
    if (location.key === key) return;
    const left = placeAt(key);
    if (scroller) left.top = heldTop ?? scroller.scrollTop;
    // A filter changed: still the same place, under a new key.
    if (historyAction === 'REPLACE' && location.pathname === pathname) {
      const place = placeAt(location.key);
      place.top = left.top;
      place.kept = new Map(left.kept);
    }
    ({ key, pathname } = location);
  });
};

/** Scrolls to `top` and stays there while the page fills in, until the person moves it themselves. */
const holdAt = (el: HTMLElement, top: number) => {
  heldTop = top;
  const place = () => { el.scrollTop = top; };
  const observer = new ResizeObserver(place);
  const stop = () => {
    heldTop = null;
    observer.disconnect();
    window.clearTimeout(timer);
    USER_MOVES.forEach((type) => window.removeEventListener(type, stop, true));
  };
  const timer = window.setTimeout(stop, HOLD_MS);
  USER_MOVES.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }));
  place();
  for (const part of [el, el.firstElementChild]) if (part) observer.observe(part);
  return stop;
};

/** For the element that scrolls: a new page opens at its top, and going back finds the page where it was left. */
export const usePlaceScroll = (ref: RefObject<HTMLElement | null>) => {
  const { key, pathname, hash } = useLocation();
  const action = useNavigationType();
  const shownPath = useRef<string | null>(null);
  const stop = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    scroller = ref.current;
    return () => {
      stop.current?.();
      scroller = null;
    };
  }, [ref]);

  useLayoutEffect(() => {
    const el = ref.current;
    const samePage = shownPath.current === pathname;
    shownPath.current = pathname;
    if (!el || (samePage && action === 'REPLACE')) return;
    stop.current?.();
    stop.current = null;
    const top = action === 'POP' ? places.get(key)?.top : undefined;
    if (top) stop.current = holdAt(el, top);
    // A hash names the row to open at, and the page scrolls to it itself.
    else if (top === 0 || (!samePage && !hash)) el.scrollTop = 0;
  }, [ref, key, pathname, hash, action]);
};

/** `useState` that going back finds as it was left. `name` is unique on the page. */
export const useKeptState = <T,>(name: string, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] => {
  const { key } = useLocation();
  const steppedBack = useNavigationType() === 'POP';
  const [value, setValue] = useState<T>(() => {
    const kept = places.get(key)?.kept;
    if (kept?.has(name)) return kept.get(name) as T;
    return initial instanceof Function ? initial() : initial;
  });
  const [seenKey, setSeenKey] = useState(key);
  if (key !== seenKey) {
    setSeenKey(key);
    const kept = steppedBack ? places.get(key)?.kept : undefined;
    if (kept?.has(name)) setValue(() => kept.get(name) as T);
  }
  useEffect(() => { placeAt(key).kept.set(name, value); }, [key, name, value]);
  return [value, setValue];
};
