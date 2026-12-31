import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { RingCard } from './RingCard';
import type { RingRow, RingTab } from './ringView';

export const RING_GRID = 'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4';

const BATCH = 24;

interface RingGridProps {
  rows: readonly RingRow[];
  tab: RingTab;
  /** Changes with the period and the filters, which start the list from its first cards again. */
  listKey: string;
  onOpen: (userId: string) => void;
}

/** The cards, a screen or two at a time, so a change of day only has to move the rings in sight. More follow on scroll. */
export const RingGrid = ({ rows, tab, listKey, onOpen }: RingGridProps) => {
  const [shown, setShown] = useState({ listKey, count: BATCH });
  if (shown.listKey !== listKey) setShown({ listKey, count: BATCH });
  const endRef = useRef<HTMLDivElement>(null);
  const hasMore = shown.count < rows.length;

  useEffect(() => {
    const end = endRef.current;
    if (!end || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setShown((s) => ({ ...s, count: s.count + BATCH })); },
      { rootMargin: '800px 0px' },
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [hasMore, shown.count]);

  return (
    <>
      <ul className={RING_GRID}>
        {rows.slice(0, shown.count).map(({ person }) => (
          <li key={person.userId} className={cn('min-w-0 [content-visibility:auto]', tab === 'ALL' ? '[contain-intrinsic-size:auto_11rem]' : '[contain-intrinsic-size:auto_7rem]')}>
            <RingCard person={person} tab={tab} onOpen={onOpen} />
          </li>
        ))}
      </ul>
      {hasMore && <div ref={endRef} aria-hidden="true" />}
    </>
  );
};
