import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import type { AlarmSnoozeChoice } from '../../../api/checklistInstances';
import { useCloseOnBack } from '../../../lib/useCloseOnBack';
import { ROW_GROUP_CLASS } from '../../../components/form';
import type { SnoozeOption } from './alarmStatus';

interface SnoozeSheetProps {
  options: readonly SnoozeOption[];
  busy: boolean;
  onPick: (choice: AlarmSnoozeChoice) => void;
  onClose: () => void;
}

/**
 * When the alarm should ring again: from the bottom on a phone, over its button on a wide screen. It is drawn inside the
 * alarm instead of as a popup of its own, because the alarm always moves itself in front of any other popup.
 */
export const SnoozeSheet = ({ options, busy, onPick, onClose }: SnoozeSheetProps) => {
  const listRef = useRef<HTMLUListElement>(null);
  useCloseOnBack(true, onClose);
  useEffect(() => listRef.current?.querySelector('button')?.focus({ preventScroll: true }), []);

  return (
    <>
      <button type="button" tabIndex={-1} aria-label="Close" onClick={onClose} className="fixed inset-0 z-10 bg-black/50 animate-in fade-in duration-200 sm:absolute sm:bg-transparent motion-reduce:animate-none" />
      <div
        role="group"
        aria-label="Ring again"
        className="fixed inset-x-2.5 bottom-[max(0.625rem,var(--safe-bottom))] z-20 flex flex-col gap-3 rounded-3xl bg-background p-3 shadow-float animate-in slide-in-from-bottom-8 fade-in duration-200 ease-out sm:absolute sm:inset-x-auto sm:bottom-[calc(100%-0.5rem)] sm:left-5 sm:w-72 sm:rounded-2xl sm:bg-surface sm:p-0 sm:slide-in-from-bottom-2 motion-reduce:animate-none dark:ring-1 dark:ring-border"
      >
        <div className="relative flex min-h-11 items-center justify-center sm:hidden">
          <button type="button" onClick={onClose} className="absolute left-0 flex min-h-11 cursor-pointer items-center rounded-full px-3 text-base text-text-muted outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40">Cancel</button>
          <h3 className="t-section font-display font-semibold">Ring again</h3>
        </div>
        <ul ref={listRef} className={cn(ROW_GROUP_CLASS, 'sm:shadow-none')}>
          {options.map(({ choice, label, when }) => (
            <li key={choice}>
              <button
                type="button"
                disabled={busy}
                onClick={() => onPick(choice)}
                className="-ml-4 flex min-h-13 w-[calc(100%+1rem)] cursor-pointer items-center justify-between gap-3 px-4 text-left text-base font-medium text-text outline-none transition-colors duration-150 ease-out hover:bg-surface-hover/60 focus-visible:bg-surface-hover disabled:opacity-50 sm:min-h-11 sm:text-sm"
              >
                {label}
                {when && <span className="text-sm font-normal tabular-nums text-text-muted">{when}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
};
