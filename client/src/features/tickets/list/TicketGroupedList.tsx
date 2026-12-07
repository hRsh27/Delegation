import { memo } from 'react';
import { WORK_GRID_CLASS } from '../../../components/workCard';
import { TicketListCard } from '../card/TicketListCard';
import { TicketGroupHeader } from './TicketGroupHeader';
import { groupChecklistStats } from './ticketGrouping';
import type { Ticket } from '../../../api/ticket';

interface TicketGroup {
  key: string;
  label: string;
  tickets: Ticket[];
}

interface TicketGroupedListProps {
  groups: TicketGroup[];
  groupBy: 'department' | 'assignee';
  onSelectTicket: (ticket: Ticket) => void;
  departmentNames: Map<string, string>;
}

const TicketGroupedListComponent = ({
  groups,
  groupBy,
  onSelectTicket,
  departmentNames,
}: TicketGroupedListProps) => {
  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => {
        const stats = groupChecklistStats(group.tickets);

        return (
          <div key={group.key} className="flex flex-col gap-3">
            <TicketGroupHeader
              label={group.label}
              groupBy={groupBy}
              ticketCount={group.tickets.length}
              stats={stats}
            />

            <ul className={WORK_GRID_CLASS}>
              {group.tickets.map((ticket, index) => (
                <li key={ticket.id}>
                  <TicketListCard
                    ticket={ticket}
                    index={index}
                    onOpen={onSelectTicket}
                    departmentName={
                      groupBy === 'department' ? undefined : departmentNames.get(ticket.departmentId ?? '')
                    }
                    hideAssignee={groupBy === 'assignee'}
                  />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
};

export const TicketGroupedList = memo(TicketGroupedListComponent);