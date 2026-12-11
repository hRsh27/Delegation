import { cn } from '@/lib/utils';
import { instanceKeyDates, type KeyDate } from '../checklistDisplay';
import type { ChecklistInstance } from '../../../api/checklistInstances';

const DAY_TONE: Record<KeyDate['key'], string> = {
  opens: 'text-text-secondary',
  due: 'font-semibold text-text',
  late: 'font-semibold text-late',
};

interface KeyDatesProps {
  instance: Pick<ChecklistInstance, 'recurrence' | 'periodStart' | 'opensTime' | 'earlyDays' | 'lateDays'>;
  className?: string;
}

export const KeyDates = ({ instance, className }: KeyDatesProps) => {
  const dates = instanceKeyDates(instance);
  if (!dates.length) return null;
  return (
    <dl className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 t-meta', className)} aria-label="Key dates">
      {dates.map((d) => (
        <div key={d.key} className="flex items-center gap-1">
          <dt className="font-medium text-text-muted">{d.label}</dt>
          <dd className={cn('tabular-nums', DAY_TONE[d.key])}>{d.day}</dd>
        </div>
      ))}
    </dl>
  );
};
