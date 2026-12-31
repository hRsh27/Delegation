import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TONE } from '../../../components/activityTimeline/activityTones';
import { formatDayTime } from '../../../lib/dateFormat';
import { isProgressUpdate } from '../../../lib/ticketProgress';
import { useSmoothHeight } from '../../../lib/useSmoothHeight';
import type { Ticket } from '../../../api/ticket';
import { historySteps } from './historySteps';
import { StatusPhotos } from './StatusPhotos';

interface TicketStatusHistoryProps {
  ticket: Ticket;
  departmentName?: string;
  /** Work updates are listed on their own while the work is going on, so they are left out here. */
  hideWorkUpdates: boolean;
  /** The hand-in whose note and photos are already at the top of the sheet. */
  handInId?: string;
  /** On a phone: the claim is a step of its own, and the viewer reads as "You". */
  phone?: boolean;
  viewerId?: string;
  onPreview: (url: string, group?: string[]) => void;
}

const VISIBLE_STEPS = 4;

export const TicketStatusHistory = ({ ticket, departmentName, hideWorkUpdates, handInId, phone = false, viewerId, onPreview }: TicketStatusHistoryProps) => {
  const [showAll, setShowAll] = useState(false);
  const list = useSmoothHeight<HTMLOListElement>(String(showAll));
  const steps = historySteps(hideWorkUpdates ? { ...ticket, statusUpdates: ticket.statusUpdates.filter((u) => !isProgressUpdate(u)) } : ticket, departmentName, phone);
  const hidden = steps.length - VISIBLE_STEPS;
  // One hidden step is not worth a tap.
  const collapsible = hidden > 1;
  const shown = collapsible && !showAll ? steps.slice(0, VISIBLE_STEPS) : steps;

  return (
    <section aria-label="Progress" className="flex min-w-0 flex-col gap-2">
      <h3 className="t-card font-display font-bold text-text">Progress</h3>
      <ol ref={list} className="flex flex-col">
        {shown.map(({ id, icon: Icon, tone, label, who, whoId, whoNote, at, remark, photos, pending }, index) => {
          const isLast = index === shown.length - 1;
          const told = id === handInId;
          return (
            <li key={id} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  aria-hidden="true"
                  className={cn('flex size-6 shrink-0 items-center justify-center rounded-full', pending ? 'border border-primary-500/50 text-primary-600 dark:text-primary-300' : cn('text-white', TONE[tone]))}
                >
                  <Icon className="size-3.5" />
                </span>
                {!isLast && <span className="my-1 min-h-3 w-0.5 flex-1 rounded-full bg-border" aria-hidden="true" />}
              </div>
              <div className={cn('flex min-w-0 flex-1 flex-col gap-1 pt-0.5', !isLast && 'pb-3')}>
                <p className="flex flex-wrap items-baseline justify-between gap-x-3 t-meta">
                  <span className="font-display font-semibold text-text">{label}</span>
                  <span className="tabular-nums text-text-muted">{[phone && viewerId && whoId === viewerId ? 'You' : who?.firstName ?? whoNote, at && formatDayTime(new Date(at))].filter(Boolean).join(', ')}</span>
                </p>
                {remark && !told && <p className="t-meta leading-relaxed whitespace-pre-wrap break-words text-text-secondary">{remark}</p>}
                {!told && <StatusPhotos photos={photos} noun="proof photo" onPreview={onPreview} />}
              </div>
            </li>
          );
        })}
      </ol>

      {collapsible && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          className="inline-flex h-9 cursor-pointer items-center gap-1 self-start rounded-lg px-2 -ml-2 t-meta font-display font-semibold text-primary-700 outline-none transition-colors duration-150 hover:bg-primary-500/10 focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:text-primary-300 pointer-coarse:h-11"
        >
          {showAll ? 'Show less' : `Show ${hidden} earlier steps`}
          <ChevronDown className={cn('size-4 transition-transform duration-150', showAll && 'rotate-180')} aria-hidden="true" />
        </button>
      )}
    </section>
  );
};
