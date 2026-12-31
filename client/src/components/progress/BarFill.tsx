import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

interface BarFillProps {
  /** 0 to 100. Anything outside is held at the end it passed. */
  percent: number;
  /** Its colour. */
  className?: string;
  style?: CSSProperties;
}

/** The filled part of a progress bar. It goes in a rounded, `overflow-hidden` track and stretches to a new value. */
export const BarFill = ({ percent, className, style }: BarFillProps) => (
  <span aria-hidden="true" className={cn('bar-fill', className)} style={{ ...style, transform: `scaleX(${Math.max(0, Math.min(100, percent)) / 100})` }} />
);
