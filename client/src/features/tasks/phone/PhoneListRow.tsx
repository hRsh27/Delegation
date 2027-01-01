import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Skeleton } from '../../../components';
import { haptic } from '../../../lib/haptics';
import { PHONE_ROW_CLASS } from './phoneClasses';
import { CARD_CLASS } from '@/components/card';

const GROUP_CLASS = `${CARD_CLASS} overflow-clip`;

interface PhoneListRowProps {
  id: string;
  title: string;
  avatar: ReactNode;
  onOpen: () => void;
  /** This person's next step, as the row's one button. Without it the row ends in an arrow. */
  action?: { label: string; onClick: () => void; /** An outline, where the page already has its one solid button. */ quiet?: boolean };
  /** A line of buttons under the row, for work that waits for a decision. */
  buttons?: ReactNode;
  /** Sits under the line about who and when. */
  extra?: ReactNode;
  /** The row whose details are open beside the list. */
  selected?: boolean;
  /** Short words in a column of their own on a wide screen. A phone says them under the line. */
  note?: ReactNode;
  /** A date and time in a column of its own on a wide screen. On a phone the row's line says it. */
  when?: ReactNode;
  /** Sits before the arrow, such as a score. */
  end?: ReactNode;
  /** Who has it and when it is due. */
  children: ReactNode;
}

/** One piece of work in a phone list: whose it is, what it is, and the next step. */
export const PhoneListRow = ({ id, title, avatar, onOpen, action, buttons, extra, selected = false, note, when, end, children }: PhoneListRowProps) => (
  <li className={cn(PHONE_ROW_CLASS, 'transition-colors duration-150 ease-out', selected && 'bg-primary-100/70 dark:bg-primary-500/20', buttons && 'max-sm:flex-col max-sm:items-stretch')}>
    <button
      type="button"
      onClick={onOpen}
      aria-current={selected || undefined}
      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2.5 pl-3 text-left outline-none transition-colors duration-150 ease-out active:bg-surface-hover pointer-fine:hover:bg-surface-hover/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]"
    >
      {avatar}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span data-view-key={id} className="line-clamp-2 break-words t-card font-display font-semibold text-text">{title}</span>
        <span className="flex min-w-0 flex-col t-meta text-text-muted">{children}</span>
        {note && <span className="t-meta text-text-muted sm:hidden">{note}</span>}
        {extra}
      </span>
      {note && <span className="w-24 shrink-0 truncate text-sm text-text-muted max-sm:hidden">{note}</span>}
      {when && <span className="w-44 shrink-0 text-sm font-medium tabular-nums text-text max-sm:hidden">{when}</span>}
      {end}
      {!action && <ChevronRight size={16} className={cn('mr-3 shrink-0 text-text-light', buttons && 'sm:hidden')} aria-hidden="true" />}
    </button>
    {action && (
      <button
        type="button"
        onClick={() => { haptic('tap'); action.onClick(); }}
        aria-label={`${action.label}: ${title}`}
        className="group flex min-h-11 shrink-0 cursor-pointer items-center pr-3 pl-2 outline-none [-webkit-tap-highlight-color:transparent]"
      >
        <span className={cn('flex h-8 items-center rounded-full px-3.5 t-meta font-display font-semibold transition-[background-color,scale] duration-150 ease-out group-active:scale-[0.985] group-focus-visible:ring-2 group-focus-visible:ring-primary-500/40', action.quiet ? 'border border-border bg-surface text-text' : 'bg-primary-600 text-white')}>
          {action.label}
        </span>
      </button>
    )}
    {buttons && <div className="flex items-center gap-2 pr-3 pb-3 pl-16 sm:shrink-0 sm:pb-0 sm:pl-2">{buttons}</div>}
  </li>
);

interface PhoneDecisionProps {
  title: string;
  /** The button that says no, such as "Decline" or "Send back". */
  backLabel: string;
  onBack: () => void;
  onApprove: () => void;
  approving?: boolean;
  busy?: boolean;
}

/** The two answers to work that waits for this person, under its row. */
export const PhoneDecision = ({ title, backLabel, onBack, onApprove, approving = false, busy = false }: PhoneDecisionProps) => (
  <>
    <Button variant="outline" disabled={busy} onClick={onBack} aria-label={`${backLabel}: ${title}`} className="h-11 min-w-0 flex-1 font-display sm:h-9 sm:pointer-coarse:h-11">{backLabel}</Button>
    <Button variant="success" disabled={busy} isLoading={approving} onClick={onApprove} aria-label={`Approve: ${title}`} className="h-11 min-w-0 flex-1 font-display sm:h-9 sm:pointer-coarse:h-11">Approve</Button>
  </>
);

/** A titled group of rows. The count is left out while more pages are still to load, when it would be too low. */
export const PhoneListSection = ({ title, count, line, aside, children }: { title: string; count?: number; /** Said after the title, in quiet words. */ line?: string; /** Sits at the end of the title line. */ aside?: ReactNode; children: ReactNode }) => (
  <section aria-label={title} className="flex flex-col gap-1.5">
    <h2 className="flex items-baseline gap-1.5 px-1 t-meta font-display font-semibold text-text-secondary">
      {title}
      {count !== undefined && <span className="font-medium tabular-nums text-text-light">{count}</span>}
      {line && <span className="min-w-0 truncate font-medium">{line}</span>}
      {aside && <span className="ml-auto">{aside}</span>}
    </h2>
    <ul className={GROUP_CLASS}>{children}</ul>
  </section>
);

export const PhoneListSkeleton = ({ label, rows = 6 }: { label: string; rows?: number }) => (
  <ul className={GROUP_CLASS} role="status" aria-label={label}>
    {Array.from({ length: rows }, (_, i) => (
      <li key={i} className={cn(PHONE_ROW_CLASS, 'gap-3 px-3 py-2.5')}>
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-4/5 rounded-md" />
          <Skeleton className="h-3 w-2/5 rounded-md" />
        </div>
      </li>
    ))}
  </ul>
);
