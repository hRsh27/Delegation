import { cn } from '@/lib/utils';
import { formatWholePct } from '../../../lib/percent';
import { fillTone, formatCount, lowFill } from './fillCount';

interface AnswersOkCellProps {
  /** Good and checked answers; leave both out where only the percentage is known. */
  good?: number;
  checked?: number;
  pct: number | null | undefined;
  /** How many were filled out of how many were due, so a figure built on very little reads as such. */
  filled: number | undefined;
  due: number | undefined;
  unit: 'checklist' | 'day';
  emptyTitle?: string;
}

const plural = (n: number, unit: string) => `${formatCount(n)} ${unit}${n === 1 ? '' : 's'}`;

/**
 * The share of OK answers among the ones given. It never counts missed checklists, so when less than half
 * were filled the figure turns grey and says how few it rests on, instead of a green 100% beside a missed month.
 */
export const AnswersOkCell = ({ good, checked, pct, filled, due, unit, emptyTitle }: AnswersOkCellProps) => {
  if (pct == null || checked === 0) {
    return (
      <span className="flex flex-col items-end leading-tight" title={emptyTitle}>
        <span className="t-card font-display font-semibold text-text-light">–</span>
      </span>
    );
  }
  const thin = lowFill(filled, due);
  const answers = good !== undefined && checked !== undefined ? `${formatCount(good)} of ${formatCount(checked)} answers` : null;
  const basis = filled !== undefined ? `from ${plural(filled, unit)} filled` : null;
  const title = [
    answers && basis ? `${answers} OK, ${basis}${due ? ` out of ${formatCount(due)}` : ''}.` : null,
    'Missed checklists are not counted here.',
  ].filter(Boolean).join(' ');

  return (
    <span className="flex flex-col items-end leading-tight tabular-nums" title={title}>
      <span className={cn('t-card font-display font-bold whitespace-nowrap', thin ? 'text-text-muted' : fillTone(pct).text)}>{formatWholePct(pct)}</span>
      {answers && <span className="t-meta font-medium text-text-muted whitespace-nowrap">{answers}</span>}
      {thin && basis && <span className="t-meta font-medium text-warning whitespace-nowrap">only {plural(filled ?? 0, unit)} filled</span>}
    </span>
  );
};
