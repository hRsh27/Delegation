import { useState } from 'react';
import { Hand, UserPlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '../../../components';
import { WORK_CARD_TITLE_CLASS, WORK_CODE_CLASS, WORK_META_CLASS, WorkPill } from '../../../components/workCard';
import { roughSpan } from '../../../lib/duration';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PhoneListRow } from '../../tasks/phone/PhoneListRow';
import { personName, phoneTicketStatus } from '../phone/phoneTicketDisplay';
import { formatWaiting } from '../../verification/verificationModel';
import { TicketDetail } from '../TicketDetail';
import { ticketCode } from '../ticketDisplay';
import { useUpdateTicketMutation } from '../hook';
import { GiveTicketDialog } from './GiveTicketDialog';
import type { Ticket } from '../../../api/ticket';
import { CARD_CLASS } from '@/components/card';

const HOUR_MS = 3_600_000;
/** After this long without a claim the card turns amber; the server sends its one reminder at the same point. */
const CLAIM_LATE_HOURS = 4;

interface UnclaimedTicketRowProps {
  ticket: Ticket;
  now: number;
  departmentName?: string;
}

/** An approved ticket that nobody has claimed yet, so the head can see it and hand it to a person. */
export const UnclaimedTicketRow = ({ ticket, now, departmentName }: UnclaimedTicketRowProps) => {
  const isPhone = useIsPhone();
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

  const dialogs = (
    <>
      {giving && <GiveTicketDialog open ticket={ticket} isPending={update.isPending} onCancel={() => setGiving(false)} onConfirm={give} />}
      {detailOpen && <TicketDetail ticket={ticket} onClose={() => setDetailOpen(false)} />}
    </>
  );

  if (isPhone) {
    return (
      <>
        <PhoneListRow
          id={ticket.id}
          title={ticket.title}
          avatar={<PhoneAvatar name={personName(ticket.assignee)} icon={Hand} status={phoneTicketStatus(ticket)} />}
          onOpen={() => setDetailOpen(true)}
          action={{ label: 'Give', onClick: () => setGiving(true) }}
        >
          <span className="break-words">
            {holder ? `Given to ${holder}, not claimed` : 'Open to the team'} · <span className={cn('tabular-nums', late && 'font-semibold text-alert dark:text-danger')}>{roughSpan(now - since)}</span>
          </span>
        </PhoneListRow>
        {dialogs}
      </>
    );
  }

  return (
    <article className={cn(CARD_CLASS, 'flex flex-col gap-3 border border-transparent p-4 transition-colors duration-200 ease-out pointer-fine:hover:border-primary-500/40')}>
      <button
        type="button"
        onClick={() => setDetailOpen(true)}
        className="flex min-w-0 flex-col gap-2 rounded-lg text-left outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className={WORK_CODE_CLASS}>{ticketCode(ticket.id)}</span>
          <span className="ml-auto flex shrink-0">
            <WorkPill label={`Unclaimed ${formatWaiting(since, now)}`} tone={late ? 'warning' : 'neutral'} />
          </span>
        </span>
        <span className={WORK_CARD_TITLE_CLASS}>{ticket.title}</span>
        <span className={WORK_META_CLASS} title={meta}>{meta}</span>
      </button>

      <div className="mt-auto flex items-center border-t border-border/50 pt-3">
        <Button
          size="sm"
          variant={late ? 'primary' : 'outline'}
          onClick={() => setGiving(true)}
          className="w-full font-display"
        >
          <UserPlus size={16} aria-hidden="true" />
          {holder ? 'Give to someone else' : 'Give to someone'}
        </Button>
      </div>

      {dialogs}
    </article>
  );
};
