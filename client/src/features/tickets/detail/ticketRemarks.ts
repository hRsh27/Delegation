import { progressUpdatesOf } from '../../../lib/ticketProgress';
import type { Ticket, TicketAttachment } from '../../../api/ticket';

export interface TicketRemark {
  id: string;
  name: string;
  at: string;
  text: string;
  photos?: TicketAttachment[];
}

/** Work updates and remarks in one list, newest first. */
export const ticketRemarks = (ticket: Pick<Ticket, 'status' | 'statusUpdates' | 'comments'>): TicketRemark[] => [
  ...progressUpdatesOf(ticket).map((u) => ({ id: u.id, name: u.changedByUser?.firstName ?? 'Someone', at: u.createdAt, text: u.remark, photos: u.photos })),
  ...(ticket.comments ?? []).map((c) => ({ id: c.id, name: c.author?.firstName ?? 'Someone', at: c.createdAt, text: c.body })),
].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
