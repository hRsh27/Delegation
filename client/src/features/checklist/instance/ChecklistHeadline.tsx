import { cn } from '@/lib/utils';
import { ChecklistProgressBar, CountUp, RollingCount } from '../../../components';
import { complianceToneClass, instanceProgressToneClass } from '../checklistDisplay';

interface ChecklistHeadlineProps {
  done:       number;
  total:      number;
  progress:   number;
  overdue:    boolean;
  compliance: number | null;
  className?: string;
}

export const ChecklistHeadline = ({ done, total, progress, overdue, compliance, className }: ChecklistHeadlineProps) => (
  <div className={cn('flex flex-col gap-2 tabular-nums', className)}>
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <span className="flex items-baseline gap-2.5">
        <span className={cn('t-stat font-display font-bold leading-none', instanceProgressToneClass(overdue, progress === 100))}><CountUp value={progress} />%</span>
        <span data-tally="" className="inline-block t-meta font-medium text-text-secondary">{total === 0 ? 'All not applicable' : <><RollingCount value={done} /> of {total} done</>}</span>
      </span>
      {compliance !== null && (
        <span className="t-meta font-medium text-text-muted">
          Compliance <span className={cn('font-display font-bold', complianceToneClass(compliance))}>{compliance}%</span>
        </span>
      )}
    </div>
    <ChecklistProgressBar done={done} total={total} tone={overdue ? 'danger' : 'auto'} bare />
  </div>
);
