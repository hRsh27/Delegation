import type { Ticket } from '../../../api/ticket';

export const TICKET_BOARD_COLUMNS: Ticket['status'][] = ['OPEN', 'IN_PROGRESS', 'ON_HOLD', 'PENDING_APPROVAL', 'CLOSED'];
