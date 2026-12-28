import type { Key, ReactNode } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { CLOSED, GLIDE, OPEN, ROW, STILL } from './glide';

interface SmoothRowsProps<T> {
  label?: string;
  items: readonly T[];
  rowKey: (item: T) => Key;
  className?: string;
  children: (item: T, index: number) => ReactNode;
}

/** A list whose rows open as they are added and close as they are removed. The first rows are simply there. */
export const SmoothRows = <T,>({ label, items, rowKey, className, children }: SmoothRowsProps<T>) => {
  const transition = useReducedMotion() ? STILL : GLIDE;
  return (
    <ul aria-label={label} className={className}>
      <AnimatePresence initial={false}>
        {items.map((item, i) => (
          <m.li key={rowKey(item)} initial={CLOSED} animate={OPEN} exit={CLOSED} transition={transition} className={ROW}>
            {children(item, i)}
          </m.li>
        ))}
      </AnimatePresence>
    </ul>
  );
};

interface SmoothShowProps {
  show: boolean;
  className?: string;
  children: ReactNode;
}

/** Something that comes and goes, such as a warning, without making what is under it jump. */
export const SmoothShow = ({ show, className, children }: SmoothShowProps) => {
  const transition = useReducedMotion() ? STILL : GLIDE;
  return (
    <AnimatePresence initial={false}>
      {show && (
        <m.div initial={CLOSED} animate={OPEN} exit={CLOSED} transition={transition} className={cn(ROW, className)}>
          {children}
        </m.div>
      )}
    </AnimatePresence>
  );
};
