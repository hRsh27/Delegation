import { TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { HodWait } from '../../lib/hodLate';

interface HodLateLineProps {
  wait: HodWait;
  /** What the HOD is asked to do. */
  ask?: string;
  className?: string;
}

/** Red line on something the HOD has left waiting: tinted when late, solid when very late. */
export const HodLateLine = ({ wait: { days, veryLate }, ask = 'please approve', className }: HodLateLineProps) => (
  <span
    className={cn(
      'flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 t-meta font-display font-semibold',
      veryLate ? 'border-alert bg-alert text-white' : 'border-danger/30 bg-danger/8 text-danger',
      className,
    )}
  >
    <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
    <span className="min-w-0">Waiting {days} days. HOD, {ask}.</span>
  </span>
);
