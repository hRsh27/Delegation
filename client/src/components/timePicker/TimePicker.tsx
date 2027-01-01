import { useState, type ReactElement } from 'react';
import { Clock, Pencil, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '../button';
import { ClockPicker } from '../dateTime/ClockPicker';
import { PickerShell } from '../dateTime/PickerShell';
import { PICKER_SHEET_QUERY, formatClock, withClock } from '../dateTime/calendarCore';
import { useMediaQuery } from '../../lib/useMediaQuery';

interface TimePickerProps {
  /** A 24-hour time such as "18:30", or an empty string. */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  triggerClassName?: string;
  disabled?: boolean;
  prefix?: string;
  label?: string;
  /** A button of your own instead of the field. */
  trigger?: ReactElement;
  /** Usual times to tap on a phone, such as "09:00". Any other time is one more tap away. */
  quickTimes?: readonly string[];
}

/** Any day does: only the clock part is read back. */
const ANY_DAY = new Date(2000, 0, 1);

const toDate = (value: string): Date | null => {
  const [hour, minute] = value.split(':').map(Number);
  return value && Number.isFinite(hour) && Number.isFinite(minute) ? withClock(ANY_DAY, hour, minute) : null;
};

const toValue = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export function TimePicker({ value, onChange, placeholder = 'Select a time', className, triggerClassName, disabled = false, prefix, label, trigger, quickTimes }: TimePickerProps) {
  const [open, setOpen] = useState(false);
  const picked = toDate(value);
  const text = picked && formatClock(picked);
  const sheet = useMediaQuery(PICKER_SHEET_QUERY);
  const [anyTime, setAnyTime] = useState(false);
  const showQuick = sheet && !!quickTimes && !anyTime;

  const changeOpen = (next: boolean) => {
    if (disabled) return;
    if (next) setAnyTime(!!value && !quickTimes?.includes(value));
    setOpen(next);
  };

  return (
    <PickerShell
      open={open}
      onOpenChange={changeOpen}
      bare={!!trigger}
      plain={!!trigger}
      wrapperClassName={className}
      title={label ?? prefix ?? 'Choose a time'}
      popoverClassName="w-44"
      sheetFooter={
        <Button variant="primary" onClick={() => setOpen(false)} disabled={!text} className="h-11 w-full font-display">
          {text ? `Set ${text}` : 'Pick a time'}
        </Button>
      }
      trigger={trigger ?? (
        <button
          type="button"
          disabled={disabled}
          className={cn('field-box flex items-center gap-2 text-left cursor-pointer', text && !disabled && 'pr-10 pointer-coarse:pr-12', triggerClassName)}
        >
          <Clock size={16} className="shrink-0 text-text-muted" aria-hidden />
          <span className={cn('truncate', text ? 'text-text' : 'text-text-light font-normal')}>
            {prefix && <span className="font-medium text-text-muted">{prefix} </span>}
            {text ?? placeholder}
          </span>
        </button>
      )}
      triggerAside={text && !disabled && (
        <button
          type="button"
          aria-label="Clear time"
          onClick={(e) => { e.stopPropagation(); onChange(''); }}
          className="absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-text-muted transition-colors duration-150 cursor-pointer outline-none hover:bg-surface-hover hover:text-danger focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:after:absolute pointer-coarse:after:-inset-2"
        >
          <X size={16} />
        </button>
      )}
    >
      {showQuick ? (
        <>
          <div role="group" aria-label="Usual times" className="grid grid-cols-3 gap-2">
            {quickTimes.map((time) => {
              const date = toDate(time);
              const on = time === value;
              return date && (
                <button
                  key={time}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onChange(time)}
                  className={cn(
                    'h-11 cursor-pointer rounded-lg border text-sm font-display font-semibold tabular-nums outline-none transition-[color,background-color,border-color,scale] duration-150 ease-out active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]',
                    on ? 'border-transparent bg-primary-600 text-white' : 'border-border text-text',
                  )}
                >
                  {formatClock(date)}
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => setAnyTime(true)} className="flex min-h-11 cursor-pointer items-center gap-3 text-left text-base text-text-muted outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40">
            <Pencil size={16} aria-hidden="true" /> Another time
          </button>
        </>
      ) : (
        <ClockPicker value={picked} onChange={(next) => onChange(toValue(next))} fallbackDay={ANY_DAY} className="h-72" />
      )}
    </PickerShell>
  );
}
