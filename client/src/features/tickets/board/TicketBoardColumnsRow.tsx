import { memo, useMemo } from 'react';
import { BoardGlide, boardFitsRow, boardRowClass } from '../../../components/boardColumn';
import type { Ticket } from '../../../api/ticket';
import { TicketBoardColumn } from './TicketBoardColumn';
import { TICKET_BOARD_COLUMNS } from './ticketBoardColumns';

export interface TicketBoardColumnsRowProps {
  tickets: Ticket[];
  onOpen: (ticket: Ticket) => void;
  departmentNames?: Map<string, string>;
}

export const TicketBoardColumnsRow = memo(({ tickets, onOpen, departmentNames }: TicketBoardColumnsRowProps) => {
  const byStatus = useMemo(() => {
    const map = new Map<Ticket['status'], Ticket[]>();
    for (const status of TICKET_BOARD_COLUMNS) map.set(status, []);
    for (const ticket of tickets) map.get(ticket.status)?.push(ticket);
    return map;
  }, [tickets]);

  return (
    <BoardGlide cards={tickets} className={boardRowClass(TICKET_BOARD_COLUMNS.length)}>
      {TICKET_BOARD_COLUMNS.map((status) => (
        <TicketBoardColumn
          key={status}
          status={status}
          tickets={byStatus.get(status) ?? []}
          fillsRow={boardFitsRow(TICKET_BOARD_COLUMNS.length)}
          onOpen={onOpen}
          departmentNames={departmentNames}
        />
      ))}
    </BoardGlide>
  );
});
