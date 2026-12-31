import { memo } from 'react';
import { cn } from '@/lib/utils';
import { CountUp } from '../../../components';
import { formatWholePct } from '../../../lib/percent';
import { arcsOf, STATUS_LOOK, statusOf, type RingCounts } from './ringView';

const CIRCLE = { cx: 24, cy: 24, r: 20, fill: 'none', pathLength: 100 } as const;

/**
 * One ring split by status: green for filled, blue for pending, red for missed. All three arcs stay on the page, so a
 * change of period sweeps them to their new length. The icon says the same without colour; a score shows in its place and counts to its new value.
 */
export const StatusRing = memo(function StatusRing({ ring, large = false, score }: { ring: RingCounts; large?: boolean; score?: number | null }) {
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
      {score === undefined
        ? <Icon className={cn(large ? 'size-6' : 'size-5', look.text)} />
        : <span className="t-meta font-display font-bold tabular-nums text-text">{score === null ? '–' : <CountUp value={Math.round(score)} format={formatWholePct} />}</span>}
    </span>
  );
});
