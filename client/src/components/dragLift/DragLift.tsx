import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface DragLiftProps {
  /** A wide row tilts less than a card, or its ends would swing too far. */
  shape?: 'card' | 'row';
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** What is being dragged, picked up off the page. Goes inside a `DragOverlay` that lands with `settleIntoSlot`. */
export const DragLift = ({ shape = 'card', className, style, children }: DragLiftProps) => (
  <div data-drag-lift={shape} style={style} className={cn('cursor-grabbing will-change-transform', className)}>
    {children}
  </div>
);
