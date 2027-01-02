import { cn } from '@/lib/utils';
import type { LeaveEntry } from '../../api/leave';
import { halfText, isHalfDay } from '../../lib/dayPart';
import { dayFromKey, weekdayText } from '../../lib/dayText';
import { addDays } from './leaveDisplay';
import { CARD_CLASS } from '@/components/card';

const DAYS = 7;

/** How many people are away on each of the next seven days. */
export const AwayWeek = ({ entries, today }: { entries: readonly LeaveEntry[]; today: string }) => {
  const approved = entries.filter((e) => e.status === 'APPROVED');
  const days = Array.from({ length: DAYS }, (_, i) => {
    const date = addDays(today, i);
    return { date, names: approved.filter((e) => e.startDate <= date && e.endDate >= date).map((e) => [e.userName, isHalfDay(e.dayPart) && `(${halfText(e.dayPart)})`].filter(Boolean).join(' ')) };
  });
  return (
    <section aria-label="Away in the next 7 days" className="flex flex-col gap-1.5">
      <h2 className="px-1 t-meta font-display font-semibold text-text-secondary">Away in the next 7 days</h2>
      <ul className={cn(CARD_CLASS, 'grid grid-cols-7 px-2 py-3')}>
        {days.map(({ date, names }) => {
          const day = dayFromKey(date);
          return (
            <li key={date} title={names.join(', ') || 'Nobody away'} className="flex min-w-0 flex-col items-center gap-1.5">
              <span className="t-meta text-text-muted">{weekdayText(day)}</span>
              <span className="text-sm font-display font-semibold tabular-nums text-text">{day.getDate()}</span>
              <span className={cn('flex size-7 items-center justify-center rounded-full t-meta font-display font-semibold tabular-nums', names.length ? 'bg-solid-checklist text-white' : 'bg-coral-50 text-text-muted dark:bg-background')}>
                <span className="sr-only">{names.length} away</span>
                <span aria-hidden="true">{names.length || '–'}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
