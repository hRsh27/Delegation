import { useRef, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';
import { keyFromDay, longDayText } from '../../lib/dayText';
import { useIsPhone } from '../../lib/useMediaQuery';
import { CALENDAR_KIND, WEEKDAY_LABELS, type CalendarItem } from './calendarDisplay';
import { CARD_CLASS } from '@/components/card';

const MAX_DOTS = 4;
/** One more than this still fits, so "1 more" is never said. */
const MAX_NAMES = 2;

const KEY_STEPS: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

const DayDots = ({ items }: { items: CalendarItem[] }) => (
  <span className="flex h-1.5 items-center justify-center gap-0.5">
    {items.slice(0, MAX_DOTS).map((item) => <span key={item.id} className={cn('size-1.5 rounded-full', CALENDAR_KIND[item.kind].tone)} />)}
  </span>
);

const DayNames = ({ items }: { items: CalendarItem[] }) => {
  const shown = items.length > MAX_NAMES + 1 ? items.slice(0, MAX_NAMES) : items;
  const more = items.length - shown.length;
  return (
    <span className="flex min-w-0 flex-col gap-0.5 t-meta font-medium">
      {shown.map((item) => (
        <span key={item.id} className="flex min-w-0 gap-1.5">
          <span className={cn('mt-1.5 size-1.5 shrink-0 rounded-full', CALENDAR_KIND[item.kind].tone)} />
          <span className={cn('min-w-0 break-words', shown.length > MAX_NAMES || more > 0 ? 'line-clamp-1' : 'line-clamp-2', item.late && 'text-alert dark:text-danger', item.completed && 'text-text-muted line-through')}>{item.title}</span>
        </span>
      ))}
      {more > 0 && <span className="text-text-muted">{more} more</span>}
    </span>
  );
};

interface CalendarGridProps {
  days: Date[];
  month: number;
  /** YYYY-MM-DD */
  today: string;
  selected: string;
  itemsByDay: ReadonlyMap<string, CalendarItem[]>;
  onSelect: (day: Date) => void;
}

/** A month from Sunday to Saturday: dots under each day on a phone, names where there is room. */
export const CalendarGrid = ({ days, month, today, selected, itemsByDay, onSelect }: CalendarGridProps) => {
  const isPhone = useIsPhone();
  const bodyRef = useRef<HTMLDivElement>(null);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = KEY_STEPS[e.key];
    const from = days.find((d) => keyFromDay(d) === (e.target as HTMLElement).dataset.day);
    if (!from || step === undefined) return;
    e.preventDefault();
    const next = new Date(from.getFullYear(), from.getMonth(), from.getDate() + step);
    onSelect(next);
    requestAnimationFrame(() => bodyRef.current?.querySelector<HTMLElement>(`[data-day="${keyFromDay(next)}"]`)?.focus());
  };

  return (
    <div className={cn(CARD_CLASS, 'overflow-clip max-sm:px-2 max-sm:py-3')}>
      <div aria-hidden="true" className="grid grid-cols-7 text-center t-meta font-display font-medium text-text-muted">
        {WEEKDAY_LABELS.map((label) => <span key={label} className="py-1 sm:py-2.5">{label}</span>)}
      </div>
      <div ref={bodyRef} onKeyDown={onKeyDown} role="group" aria-label="Days of the month" className="grid grid-cols-7">
        {days.map((date) => {
          const key = keyFromDay(date);
          const items = itemsByDay.get(key) ?? [];
          const isSelected = key === selected;
          const isToday = key === today;
          const count = items.length === 0 ? 'nothing on this day' : `${items.length} ${items.length === 1 ? 'item' : 'items'}`;
          return (
            <button
              key={key}
              type="button"
              data-day={key}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSelect(date)}
              aria-pressed={isSelected}
              aria-current={isToday ? 'date' : undefined}
              aria-label={`${longDayText(date)}, ${count}`}
              className={cn(
                'flex min-w-0 cursor-pointer touch-manipulation flex-col outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]',
                isPhone ? 'h-11 items-center gap-0.5' : 'min-h-26 gap-1 border-t border-border/60 p-1.5 text-left transition-colors duration-150 ease-out pointer-fine:hover:bg-surface-hover/60 [&:not(:nth-child(7n))]:border-r',
              )}
            >
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-display font-semibold tabular-nums',
                  isSelected ? 'bg-primary-600 text-white' : date.getMonth() === month ? 'text-text' : 'text-text-light',
                  isToday && !isSelected && 'ring-2 ring-inset ring-primary-600 dark:ring-primary-300',
                )}
              >
                {date.getDate()}
              </span>
              {items.length > 0 && (isPhone ? <DayDots items={items} /> : <DayNames items={items} />)}
            </button>
          );
        })}
      </div>
    </div>
  );
};
