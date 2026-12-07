import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { AlarmClock, BellDot, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SheetGrabHandle } from '@/components/sheetGrabHandle';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '../ui/sheet';
import { haptic } from '../../lib/haptics';
import { useOrgToday } from '../../features/checklist/useOrgToday';
import { badgeSummary, type NavBadgeMap } from './useNavBadges';
import { isDismissed, parseDismissal, reminderLabel, reminderRows, reminderTone, reminderTotals, type ReminderTone } from './reminders';

const DISMISS_KEY = 'reminder-pill-dismissed';

const TONE: Record<ReminderTone, { icon: typeof AlarmClock; pill: string; tile: string }> = {
  overdue: { icon: AlarmClock, pill: 'border-danger/40 text-danger', tile: 'bg-danger text-white' },
  open: { icon: BellDot, pill: 'border-primary-500/40 text-primary-700 dark:text-primary-300', tile: 'bg-primary-700 text-white' },
};

const readDismissal = () => {
  try {
    return parseDismissal(localStorage.getItem(DISMISS_KEY));
  } catch {
    return null;
  }
};

const saveDismissal = (value: object) => {
  try {
    localStorage.setItem(DISMISS_KEY, JSON.stringify(value));
  } catch {
    void 0;
  }
};

export const ReminderPill = ({ badges }: { badges: NavBadgeMap }) => {
  const today = useOrgToday();
  const navigate = useNavigate();
  const sheetRef = useRef<HTMLDivElement>(null);
  const [dismissal, setDismissal] = useState(readDismissal);
  const [open, setOpen] = useState(false);

  const totals = reminderTotals(badges);
  const tone = reminderTone(totals);
  if (!tone || isDismissed(dismissal, today, totals)) return null;

  const look = TONE[tone];
  const Icon = look.icon;
  const rows = reminderRows(badges);

  const dismiss = () => {
    haptic('tap');
    const next = { day: today, ...totals };
    saveDismissal(next);
    setDismissal(next);
  };

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <>
      <div
        role="status"
        aria-live="polite"
        className={cn(
          'app-bottom-chrome fixed left-3 z-30 flex max-w-[calc(100%-6.5rem)] items-center rounded-full border bg-surface motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 md:hidden',
          look.pill,
        )}
        style={{ bottom: 'calc(6.25rem + env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          onClick={() => { haptic('tap'); setOpen(true); }}
          aria-haspopup="dialog"
          aria-label={`Reminders: ${reminderLabel(totals)}. Open the list.`}
          className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-full py-1 pl-1 pr-2 outline-none transition-transform duration-150 ease-out active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]"
        >
          <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full', look.tile)} aria-hidden="true">
            <Icon size={15} strokeWidth={2.5} />
          </span>
          <span className="truncate t-meta font-display font-bold tabular-nums">{reminderLabel(totals)}</span>
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Hide reminders for today"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted outline-none transition-colors duration-150 ease-out hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent ref={sheetRef} side="bottom" showCloseButton={false} className="gap-0 rounded-t-2xl p-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-none">
          <SheetGrabHandle targetRef={sheetRef} onClose={() => setOpen(false)} />
          <SheetTitle className="px-4 pt-3 pb-1 t-section font-display font-bold text-text">Needs you today</SheetTitle>
          <SheetDescription className="px-4 pb-2 t-meta text-text-muted">Open work across your modules. Tap one to go there.</SheetDescription>
          <ul className="flex flex-col gap-1 px-2">
            {rows.map((row) => (
              <li key={row.to}>
                <button
                  type="button"
                  onClick={() => go(row.to)}
                  className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left outline-none transition-colors duration-150 ease-out hover:bg-surface-hover active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="t-card font-display font-bold text-text">{row.label}</span>
                    <span className={cn('t-meta tabular-nums', row.badge.overdue > 0 ? 'text-danger' : 'text-text-muted')}>{badgeSummary(row.badge)}</span>
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-text-muted" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  );
};
