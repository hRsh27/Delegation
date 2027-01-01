import { Switch } from '../../components';
import { FilterButton } from '../workPage/FilterButton';
import { RoundIcon } from '../workPage/RecordDetail';
import { CALENDAR_KIND, CALENDAR_KINDS, showingText, type CalendarKind } from './calendarDisplay';

interface CalendarFiltersProps {
  hidden: ReadonlySet<CalendarKind>;
  onToggle: (kind: CalendarKind) => void;
}

/** Which kinds of work the calendar shows. The list is also the key to its colours. */
export const CalendarFilters = ({ hidden, onToggle }: CalendarFiltersProps) => (
  <FilterButton title="Show in calendar" count={hidden.size} doneLabel="Done" text={showingText(hidden)}>
    <ul className="flex flex-col divide-y divide-border/50">
      {CALENDAR_KINDS.map((kind) => {
        const { label, icon, tone } = CALENDAR_KIND[kind];
        return (
          <li key={kind} className="flex min-h-14 items-center gap-3 text-base text-text">
            <RoundIcon icon={icon} tone={tone} />
            <span className="min-w-0 flex-1">{label}</span>
            <Switch checked={!hidden.has(kind)} onChange={() => onToggle(kind)} aria-label={label} />
          </li>
        );
      })}
    </ul>
  </FilterButton>
);
