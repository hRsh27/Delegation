import type { ReactNode } from 'react';
import { CalendarX2, ChevronRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ChecklistInstance } from '../../../api/checklistInstances';
import { formatPeriodSpan, splitRunTitle } from '../checklistDisplay';

const STRIP = 'flex min-h-11 w-full items-center gap-3 rounded-lg bg-alert py-2 pl-2 pr-3 text-left text-white';

interface DangerStripProps {
  icon: LucideIcon;
  children: ReactNode;
  onClick?: () => void;
}

/** A solid red line above a list for what needs the person now. */
export const DangerStrip = ({ icon: Icon, children, onClick }: DangerStripProps) => {
  const body = (
    <>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-white">
        <Icon size={16} aria-hidden />
      </span>
      {children}
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(STRIP, 'cursor-pointer outline-none transition-[filter,transform] duration-150 ease-out hover:brightness-110 active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 [-webkit-tap-highlight-color:transparent]')}>
      {body}
    </button>
  ) : (
    <div role="alert" className={STRIP}>{body}</div>
  );
};

const NAMED = 2;

interface MissedStripProps {
  count: number;
  /** The newest ones, to name. */
  latest: readonly ChecklistInstance[];
  /** Such as "this month". */
  period: string;
  onView: () => void;
}

/** What the person missed, audits and checklists alike. It stays for the whole period, long after they left the list. */
export const MissedStrip = ({ count, latest, period, onView }: MissedStripProps) => {
  const named = latest.slice(0, NAMED);
  const more = count - named.length;
  return (
    <DangerStrip icon={CalendarX2} onClick={onView}>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="t-card font-display font-semibold">You missed {count} {period}</span>
        <span className="t-meta font-medium max-sm:hidden">
          {named.map((run) => `${splitRunTitle(run.title).name}, ${formatPeriodSpan(run, true)}`).join(' · ')}{more > 0 && ` and ${more} more`}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-0.5 t-meta font-display font-semibold">
        View
        <ChevronRight size={16} aria-hidden />
      </span>
    </DangerStrip>
  );
};
