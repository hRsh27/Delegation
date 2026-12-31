import { useCallback, useMemo, useSyncExternalStore } from 'react';

const mediaQueryCache = new Map<string, MediaQueryList>();

function getMediaQueryList(query: string): MediaQueryList {
  let mql = mediaQueryCache.get(query);
  if (!mql) {
    mql = window.matchMedia(query);
    mediaQueryCache.set(query, mql);
  }
  return mql;
}

export function useMediaQuery(query: string): boolean {
  const mql = useMemo(() => getMediaQueryList(query), [query]);
  const subscribe = useCallback(
    (callback: () => void) => {
      mql.addEventListener('change', callback);
      return () => mql.removeEventListener('change', callback);
    },
    [mql],
  );
  const getSnapshot = useCallback(() => mql.matches, [mql]);

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

/** Below Tailwind's `sm`: the widths where popups become bottom sheets. */
export const useIsPhone = () => useMediaQuery('(max-width: 639px)');

export const useIsMobile = () => useMediaQuery('(max-width: 767px)');

/** A mouse or trackpad: safe to focus a field on open without a phone keyboard covering the sheet. */
export const useFinePointer = () => useMediaQuery('(pointer: fine)');

export const usePrefersReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');
