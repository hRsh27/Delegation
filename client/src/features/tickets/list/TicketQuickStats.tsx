import { StatusFigureStats, type StatusFigureItem } from "../../dashboard/StatusFigureStats";
import { StatusPhoneStrip } from "../../dashboard/StatusPhoneStrip";
import { workPhoneItems } from "../../dashboard/statusPhoneItems";

export type TicketQuickFilterKey = 'pending' | 'completed' | 'due' | 'delayed';

export interface TicketQuickFilterCounts {
  pending: number;
  completed: number;
  due: number;
  delayed: number;
}

const ITEMS: readonly StatusFigureItem<TicketQuickFilterKey>[] = [
  { key: 'pending', kind: 'pending', label: 'Pending', help: 'Tickets still open. Tap to show only these, tap again to show all.' },
  { key: 'completed', kind: 'completed', label: 'Completed', short: 'Done', help: 'Tickets that are finished. Tap to show only these, tap again to show all.' },
  { key: 'due', kind: 'due', label: 'On time', short: 'On time', help: 'Tickets still open and not past their deadline. Tap to show only these, tap again to show all.' },
  { key: 'delayed', kind: 'late', label: 'Delayed', help: 'Tickets past their deadline. Tap to show only these, tap again to show all.' },
];

const PHONE_ITEMS = workPhoneItems();

interface TicketQuickStatsProps {
  counts: TicketQuickFilterCounts;
  total: number;
  active: TicketQuickFilterKey | null;
  onToggle: (key: TicketQuickFilterKey) => void;
  onClear?: () => void;
  isLoading?: boolean;
  error?: boolean;
  onRetry?: () => void;
}

export const TicketQuickStats = ({ counts, total, active, onToggle, isLoading, error, onRetry }: TicketQuickStatsProps) => {
  const figures = <StatusFigureStats items={ITEMS} counts={counts} total={total} active={active} onToggle={onToggle} isLoading={isLoading} error={error} onRetry={onRetry} label="Ticket figures" phoneCompact />;
  return error ? figures : (
    <>
      <StatusPhoneStrip items={PHONE_ITEMS} counts={counts} active={active} onToggle={onToggle} isLoading={isLoading} label="Ticket figures" />
      <div className="hidden sm:block">{figures}</div>
    </>
  );
};
