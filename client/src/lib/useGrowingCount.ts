import { useEffect, useRef, useState } from 'react';

/** How many rows of a long list to draw: a batch at first, and another each time `endRef` comes near the screen. A new `listKey` starts again. */
export const useGrowingCount = (total: number, listKey: string, batch = 24) => {
  const [shown, setShown] = useState({ listKey, count: batch });
  if (shown.listKey !== listKey) setShown({ listKey, count: batch });
  const endRef = useRef<HTMLDivElement>(null);
  const hasMore = shown.count < total;

  useEffect(() => {
    const end = endRef.current;
    if (!end || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setShown((s) => ({ ...s, count: s.count + batch })); },
      { rootMargin: '800px 0px' },
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [hasMore, shown.count, batch]);

  return { count: shown.count, hasMore, endRef };
};
