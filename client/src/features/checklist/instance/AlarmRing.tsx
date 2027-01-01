import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface AlarmRingProps {
  /** How much time is left, 0 to 1. */
  share: number;
  /** Of the line, out of a ring 100 wide. */
  thickness?: number;
  className?: string;
  children: ReactNode;
}

const SIZE = 100;

/** The time left on an alarm: a white ring on the alarm's colour that empties as the time runs out. */
export const AlarmRing = ({ share, thickness = 6, className, children }: AlarmRingProps) => {
  const radius = (SIZE - thickness) / 2;
  const circle = { cx: SIZE / 2, cy: SIZE / 2, r: radius, fill: 'none', stroke: 'currentColor', strokeWidth: thickness };
  return (
    <span className={cn('relative flex shrink-0 items-center justify-center', className)}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
        <circle {...circle} className="opacity-25" />
        <circle {...circle} pathLength={1} strokeDasharray={`${share} 1`} strokeLinecap="round" className="transition-[stroke-dasharray] duration-500 ease-out motion-reduce:transition-none" />
      </svg>
      {children}
    </span>
  );
};
