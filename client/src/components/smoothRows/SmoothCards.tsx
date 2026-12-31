import type { Key, ReactNode } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useLayoutAnimations } from '../../lib/useLayoutAnimations';
import { CLOSED, GLIDE, ROW, STILL } from './glide';

export type Side = 'left' | 'right';

interface SmoothCardsProps<T> {
  items: readonly T[];
  cardKey: (item: T) => Key;
  children: (item: T) => ReactNode;
  /** `li` inside a list. */
  as?: 'div' | 'li';
  className?: string;
  /** The side a removed card slides off to, such as a decided one. */
  leaveTo?: (key: Key) => Side;
}

const SHRUNK = { opacity: 0, scale: 0.96 };
const EASE = GLIDE.ease;
/** On a phone the card slides off first, and the gap closes behind it. */
const SLIDE_THEN_FOLD = { x: { duration: 0.26, ease: EASE }, opacity: { duration: 0.24, ease: 'linear' }, height: { duration: 0.24, delay: 0.14, ease: EASE } } as const;

const slideOff = (side: Side, slides: boolean) => {
  const sign = side === 'right' ? 1 : -1;
  return slides
    ? { ...SHRUNK, x: sign * 48, transition: GLIDE }
    : { ...CLOSED, x: `${sign * 60}%`, transition: SLIDE_THEN_FOLD };
};

/**
 * The cards of a `relative` grid. One that is removed fades away and the rest slide into its place; on a phone it folds up.
 * Give it a new `key` when a search or a page changes, so only a removed card moves.
 */
export const SmoothCards = <T,>({ items, cardKey, children, as = 'div', className, leaveTo }: SmoothCardsProps<T>) => {
  const slides = useLayoutAnimations();
  const still = useReducedMotion();
  const transition = still ? STILL : GLIDE;
  const Card = as === 'li' ? m.li : m.div;
  return (
    <AnimatePresence initial={false} mode={slides ? 'popLayout' : 'sync'}>
      {items.map((item) => (
        <Card
          key={cardKey(item)}
          variants={{ leave: () => (leaveTo && !still ? slideOff(leaveTo(cardKey(item)), slides) : slides ? SHRUNK : CLOSED) }}
          layout={slides ? 'position' : false}
          exit="leave"
          transition={transition}
          className={cn('grid grid-cols-[minmax(0,1fr)]', ROW, className)}
        >
          {children(item)}
        </Card>
      ))}
    </AnimatePresence>
  );
};
