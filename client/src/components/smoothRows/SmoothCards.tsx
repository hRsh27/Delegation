import type { Key, ReactNode } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { useLayoutAnimations } from '../../lib/useLayoutAnimations';
import { CLOSED, GLIDE, ROW, STILL } from './glide';

interface SmoothCardsProps<T> {
  items: readonly T[];
  cardKey: (item: T) => Key;
  children: (item: T) => ReactNode;
}

const SHRUNK = { opacity: 0, scale: 0.96 };

/**
 * The cards of a `relative` grid. One that is removed fades away and the rest slide into its place; on a phone it folds up.
 * Give it a new `key` when a search or a page changes, so only a removed card moves.
 */
export const SmoothCards = <T,>({ items, cardKey, children }: SmoothCardsProps<T>) => {
  const slides = useLayoutAnimations();
  const transition = useReducedMotion() ? STILL : GLIDE;
  return (
    <AnimatePresence initial={false} mode={slides ? 'popLayout' : 'sync'}>
      {items.map((item) => (
        <m.div
          key={cardKey(item)}
          layout={slides ? 'position' : false}
          exit={slides ? SHRUNK : CLOSED}
          transition={transition}
          className={`grid grid-cols-[minmax(0,1fr)] ${ROW}`}
        >
          {children(item)}
        </m.div>
      ))}
    </AnimatePresence>
  );
};
