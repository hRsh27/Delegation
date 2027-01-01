import type { ActivityEvent } from '../../api/activity';
import { formatDayMonth } from '../../lib/dateFormat';
import { TICKET_STATUS_LABEL } from '../../lib/ticketStatusLabel';
import type { TicketStatus } from '../../api/ticket';

const plain = (value: string) => value.charAt(0).toUpperCase() + value.slice(1).toLowerCase().replace(/_/g, ' ');

const statusWords = ({ from, to }: ActivityEvent) => {
  const key = to?.trim().toUpperCase().replace(/\s+/g, '_');
  if (key === 'IN_PROGRESS') return from?.toUpperCase().replace(/\s+/g, '_') === 'ON_HOLD' ? 'resumed work' : 'started work';
  if (key === 'ON_HOLD') return 'put it on hold';
  if (key === 'PENDING_APPROVAL') return 'marked it completed';
  return to ? `moved it to ${TICKET_STATUS_LABEL[key as TicketStatus] ?? plain(to)}` : 'changed the status';
};

const between = (what: string, from?: string | null, to?: string | null) => `changed the ${what}${from ? ` from ${from}` : ''}${to ? ` to ${to}` : ''}`;

/** What happened, in one short sentence that follows the person's name. */
export const phoneSentence = (e: ActivityEvent, thing: string): string => {
  switch (e.kind) {
    case 'created': return `raised this ${thing}`;
    case 'status': return statusWords(e);
    case 'approved': return 'approved it';
    case 'sent_back': return 'sent it back';
    case 'due_changed': return e.to ? between('due date', e.from && formatDayMonth(new Date(e.from)), formatDayMonth(new Date(e.to))) : 'removed the due date';
    case 'priority_changed': return between('priority', e.from && plain(e.from), e.to && plain(e.to));
    case 'reassigned': return e.to ? `gave it to ${e.to}` : 'removed the assignee';
    case 'edited': return `edited the ${(e.fields ?? ['details']).join(' and ')}`;
    case 'progress': return 'added an update';
    case 'head_approved': return 'approved it for the team';
    case 'claimed': return 'claimed it';
    case 'head_claimed': return 'took it up as the head';
    case 'declined': return 'declined it';
    case 'reopened': return 'reopened it';
  }
};
