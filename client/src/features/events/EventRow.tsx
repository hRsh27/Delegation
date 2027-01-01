import type { Event } from '../../api/events';
import { clockText, dayText } from '../../lib/dayText';
import { PhoneListRow } from '../tasks/phone/PhoneListRow';
import { RoundIcon } from '../workPage/RecordDetail';
import { EVENT_KIND } from './eventDisplay';

interface EventRowProps {
  event: Event;
  /** Under "Today" the day is known, so only the time is said. */
  timeOnly: boolean;
  selected: boolean;
  onOpen: (event: Event) => void;
}

export const EventRow = ({ event, timeOnly, selected, onOpen }: EventRowProps) => {
  const kind = EVENT_KIND[event.type];
  const at = new Date(event.eventDate);
  const when = timeOnly ? clockText(at) : `${dayText(at)}, ${clockText(at)}`;
  const details = event.description?.split('\n')[0];
  return (
    <PhoneListRow id={event.id} title={event.title} avatar={<RoundIcon icon={kind.icon} tone={kind.tone} />} onOpen={() => onOpen(event)} selected={selected} when={when}>
      <span className="sr-only">{kind.label}.</span>
      <span className="truncate">
        <span className="tabular-nums sm:hidden">{when}{details && ' · '}</span>
        {details}
      </span>
    </PhoneListRow>
  );
};
