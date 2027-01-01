import { useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '../../components';
import { PickerShell } from '../../components/dateTime/PickerShell';
import { monthText, monthYearText } from '../../lib/dayText';
import { PHONE_ICON_BUTTON_CLASS } from '../tasks/phone/phoneClasses';

const MONTHS = Array.from({ length: 12 }, (_, i) => monthText(new Date(2000, i, 1)));

interface CalendarMonthPickerProps {
  year: number;
  month: number;
  onPick: (year: number, month: number) => void;
  onToday: () => void;
}

export const CalendarMonthPicker = ({ year, month, onPick, onToday }: CalendarMonthPickerProps) => {
  const [open, setOpen] = useState(false);
  const [shownYear, setShownYear] = useState(year);
  const label = monthYearText(new Date(year, month, 1));

  return (
    <PickerShell
      bare
      plain
      open={open}
      onOpenChange={(next) => {
        if (next) setShownYear(year);
        setOpen(next);
      }}
      title="Choose a month"
      popoverClassName="flex w-80 flex-col gap-3"
      trigger={(
        <button
          type="button"
          aria-live="polite"
          aria-label={`${label}. Choose another month`}
          className="flex min-h-11 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg text-base font-display font-semibold whitespace-nowrap tabular-nums text-text outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 sm:pr-3 sm:text-lg"
        >
          {label}
          <ChevronDown size={16} aria-hidden="true" className={cn('shrink-0 transition-transform duration-200', open && 'rotate-180')} />
        </button>
      )}
    >
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => setShownYear((y) => y - 1)} aria-label="Previous year" className={PHONE_ICON_BUTTON_CLASS}><ChevronLeft size={18} aria-hidden="true" /></button>
        <span aria-live="polite" className="t-section font-display font-semibold tabular-nums text-text">{shownYear}</span>
        <button type="button" onClick={() => setShownYear((y) => y + 1)} aria-label="Next year" className={PHONE_ICON_BUTTON_CLASS}><ChevronRight size={18} aria-hidden="true" /></button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {MONTHS.map((name, i) => {
          const on = shownYear === year && i === month;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={on}
              onClick={() => { onPick(shownYear, i); setOpen(false); }}
              className={cn(
                'h-11 cursor-pointer rounded-lg border text-sm font-display font-semibold outline-none transition-[color,background-color,border-color,scale] duration-150 ease-out active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40 sm:pointer-fine:h-10',
                on ? 'border-transparent bg-primary-600 text-white' : 'border-border text-text hover:border-border-hover',
              )}
            >
              {name}
            </button>
          );
        })}
      </div>
      <Button variant="outline" onClick={() => { onToday(); setOpen(false); }} className="font-display max-sm:h-11 max-sm:w-full max-sm:text-base sm:self-end">Go to today</Button>
    </PickerShell>
  );
};
