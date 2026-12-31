import type { CSSProperties } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { RingCounts } from './ringView';

const shareOf = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);

interface DayRingProps {
  ring: RingCounts;
  icon: LucideIcon | null;
  iconClassName?: string;
  /** Pending, but someone has begun: a dot in the middle. */
  started?: boolean;
  small?: boolean;
}

/**
 * The ring of one day in a grid, in the colours of `StatusRing`: green filled, blue pending, red missed. A grid draws
 * thousands, so it is one element with a painted ring and no SVG arcs.
 */
export const DayRing = ({ ring, icon: Icon, iconClassName, started = false, small = false }: DayRingProps) => {
  const due = ring.filled + ring.pending + ring.missed;
  const filled = shareOf(ring.filled, due);
  const mixed = [ring.filled, ring.pending, ring.missed].filter((n) => n > 0).length > 1;
  const style = mixed ? ({ '--filled': `${filled}%`, '--pending': `${filled + shareOf(ring.pending, due)}%` } as CSSProperties) : undefined;
  return (
    <span
      aria-hidden="true"
      style={style}
      className={cn(
        'relative flex shrink-0 items-center justify-center rounded-full',
        small ? 'size-4' : 'size-6 sm:size-7',
        mixed ? 'day-ring' : cn(small ? 'border-2' : 'border-3', ring.filled > 0 ? 'border-vivid-green' : ring.pending > 0 ? 'border-vivid-pending' : 'border-vivid-red'),
      )}
    >
      {Icon && <Icon size={small ? 8 : 12} strokeWidth={3.25} className={iconClassName} />}
      {!Icon && started && <span className={cn('rounded-full bg-vivid-pending', small ? 'size-1' : 'size-2')} />}
    </span>
  );
};
