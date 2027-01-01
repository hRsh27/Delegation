import type { Ticket } from '../../api/ticket';
import type { Task } from '../../api/task';

/** When a ticket was last sent in for approval. */
export const ticketWaitingSince = (ticket: Pick<Ticket, 'statusUpdates' | 'updatedAt'>): number => {
  const sentIn = ticket.statusUpdates.filter((u) => u.toStatus === 'PENDING_APPROVAL').map((u) => Date.parse(u.createdAt));
  return sentIn.length ? Math.max(...sentIn) : Date.parse(ticket.updatedAt);
};

export const taskWaitingSince = (task: Pick<Task, 'submittedAt' | 'updatedAt'>): number => Date.parse(task.submittedAt ?? task.updatedAt);
