import { memo } from 'react';
import { cn } from '@/lib/utils';
import type { FillRing } from '../../../api/exceptions';
import { arcsOf, STATUS_LOOK, statusOf } from './ringView';

const CIRCLE = { cx: 24, cy: 24, r: 20, fill: 'none', pathLength: 100 } as const;

/**
 * One ring split by status: green for filled, blue for pending, red for missed. All three arcs stay on the page, so a
 * change of period sweeps them to their new length. The icon says the same without colour.
 */
export const StatusRing = memo(function StatusRing({ ring, large = false }: { ring: FillRing; large?: boolean }) {
  const look = STATUS_LOOK[statusOf(ring)];
  const Icon = look.icon;
  return (
    <span className={cn('relative flex shrink-0 items-center justify-center', large ? 'size-16' : 'size-13')} aria-hidden="true">
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
        <circle {...CIRCLE} strokeWidth="5" className="stroke-border/60" />
        {arcsOf(ring).map(({ status, start, length }) => (
          <circle
            key={status}
            {...CIRCLE}
            strokeWidth="5"
            strokeDasharray={`${length} 100`}
            strokeDashoffset={-start}
            className={cn('ring-fill transition-[stroke-dasharray,stroke-dashoffset] duration-500 ease-out', STATUS_LOOK[status].stroke)}
          />
        ))}
      </svg>
      <Icon className={cn(large ? 'size-6' : 'size-5', look.text)} />
    </span>
  );
});
