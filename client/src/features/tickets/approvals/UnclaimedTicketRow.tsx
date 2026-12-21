import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { Button } from '../../../components';
import { WORK_CARD_TITLE_CLASS, WORK_CODE_CLASS, WORK_META_CLASS, WORK_NUMBER_CLASS, WorkPill, workNumber } from '../../../components/workCard';
import { formatWaiting } from '../../verification/verificationModel';
import { TicketDetail } from '../TicketDetail';
import { ticketCode } from '../ticketDisplay';
import { useUpdateTicketMutation } from '../hook';
import { GiveTicketDialog } from './GiveTicketDialog';
import type { Ticket } from '../../../api/ticket';

const HOUR_MS = 3_600_000;
/** After this long without a claim the card turns amber; the server sends its one reminder at the same point. */
const CLAIM_LATE_HOURS = 4;

interface UnclaimedTicketRowProps {
  ticket: Ticket;
  index: number;
  now: number;
  departmentName?: string;
}

/** An approved ticket that nobody has claimed yet, so the head can see it and hand it to a person. */
export const UnclaimedTicketRow = ({ ticket, index, now, departmentName }: UnclaimedTicketRowProps) => {
  const [giving, setGiving] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const update = useUpdateTicketMutation();
  const since = new Date(ticket.claimOpenedAt ?? ticket.updatedAt).getTime();
  const late = (now - since) / HOUR_MS >= CLAIM_LATE_HOURS;
  const holder = ticket.assignee?.firstName;
  const meta = [holder ? `Given to ${holder}, not claimed yet` : `Open to ${departmentName ?? 'the team'}`, holder ? departmentName : null].filter(Boolean).join(' • ');

  const give = (assigneeId: string) => {
    update.mutate({ id: ticket.id, payload: { assigneeId } }, { onSuccess: () => setGiving(false) });
  };

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-surface p-4 transition-colors duration-200 ease-out pointer-fine:hover:border-primary-500/40">
      <button
        type="button"
        onClick={() => setDetailOpen(true)}
        className="flex min-w-0 flex-col gap-2 rounded-lg text-left outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className={WORK_NUMBER_CLASS}>{workNumber(index)}</span>
          <span className={WORK_CODE_CLASS}>{ticketCode(ticket.id)}</span>
          <span className="ml-auto flex shrink-0">
            <WorkPill label={`Unclaimed ${formatWaiting(since, now)}`} tone={late ? 'warning' : 'neutral'} />
          </span>
        </span>
        <span className={WORK_CARD_TITLE_CLASS}>{ticket.title}</span>
        <span className={WORK_META_CLASS} title={meta}>{meta}</span>
      </button>

      <div className="flex items-center border-t border-border/50 pt-3 sm:justify-end">
        <Button
          variant={late ? 'primary' : 'outline'}
          onClick={() => setGiving(true)}
          className="gap-1.5 font-display transition-all duration-200 ease-out max-sm:h-11 max-sm:w-full"
        >
          <UserPlus size={16} aria-hidden="true" />
          {holder ? 'Give to someone else' : 'Give to someone'}
        </Button>
      </div>

      {giving && <GiveTicketDialog open ticket={ticket} isPending={update.isPending} onCancel={() => setGiving(false)} onConfirm={give} />}
      {detailOpen && <TicketDetail ticket={ticket} onClose={() => setDetailOpen(false)} />}
    </article>
  );
};
