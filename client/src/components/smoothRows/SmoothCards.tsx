import type { Key, ReactNode } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useLayoutAnimations } from '../../lib/useLayoutAnimations';
import { CLOSED, GLIDE, ROW, STILL } from './glide';

interface SmoothCardsProps<T> {
  items: readonly T[];
  cardKey: (item: T) => Key;
  children: (item: T) => ReactNode;
  /** `li` inside a list. */
  as?: 'div' | 'li';
  className?: string;
}

const SHRUNK = { opacity: 0, scale: 0.96 };

/**
 * The cards of a `relative` grid. One that is removed fades away and the rest slide into its place; on a phone it folds up.
 * Give it a new `key` when a search or a page changes, so only a removed card moves.
 */
export const SmoothCards = <T,>({ items, cardKey, children, as = 'div', className }: SmoothCardsProps<T>) => {
  const slides = useLayoutAnimations();
  const transition = useReducedMotion() ? STILL : GLIDE;
  const Card = as === 'li' ? m.li : m.div;
  return (
    <AnimatePresence initial={false} mode={slides ? 'popLayout' : 'sync'}>
      {items.map((item) => (
        <Card
          key={cardKey(item)}
          layout={slides ? 'position' : false}
          exit={slides ? SHRUNK : CLOSED}
          transition={transition}
          className={cn('grid grid-cols-[minmax(0,1fr)]', ROW, className)}
        >
          {children(item)}
        </Card>
      ))}
    </AnimatePresence>
  );
};
