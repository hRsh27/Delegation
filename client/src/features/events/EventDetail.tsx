import { Calendar, Pencil, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { Event } from '../../api/events';
import { Button } from '../../components';
import { keyFromDay, momentText } from '../../lib/dayText';
import { PHONE_ICON_BUTTON_CLASS } from '../tasks/phone/phoneClasses';
import { PhoneFact } from '../tasks/phone/PhoneFact';
import { RecordDetail, RecordFacts, RecordHead, useDetailBeside } from '../workPage/RecordDetail';
import { EVENT_KIND } from './eventDisplay';

interface EventDetailProps {
  event: Event;
  now: number;
  /** Left out for people who only read. */
  onEdit?: () => void;
  onDelete?: () => void;
  onLeave: () => void;
}

export const EventDetail = ({ event, now, onEdit, onDelete, onLeave }: EventDetailProps) => {
  const beside = useDetailBeside();
  const navigate = useNavigate();
  const at = new Date(event.eventDate);
  const canManage = !!onEdit && !!onDelete;

  return (
    <RecordDetail
      title="Event"
      description={event.title}
      onLeave={onLeave}
      action={canManage && !beside && (
        <span className="flex">
          <button type="button" aria-label="Edit event" onClick={onEdit} className={PHONE_ICON_BUTTON_CLASS}><Pencil size={18} aria-hidden="true" /></button>
          <button type="button" aria-label="Delete event" onClick={onDelete} className={PHONE_ICON_BUTTON_CLASS}><Trash2 size={18} aria-hidden="true" /></button>
        </span>
      )}
      footer={canManage && beside ? (
        <>
          <Button size="lg" variant="outline" className="min-w-0 flex-1 font-display" onClick={onDelete}>Delete</Button>
          <Button size="lg" variant="outline" className="min-w-0 flex-1 font-display" onClick={onEdit}>Edit</Button>
        </>
      ) : (
        <Button size="lg" variant="outline" className="w-full font-display" onClick={() => navigate(`/calendar?day=${keyFromDay(at)}`, { viewTransition: true })}>
          <Calendar size={16} aria-hidden="true" /> Open in calendar
        </Button>
      )}
    >
      <RecordHead status={EVENT_KIND[event.type]} title={event.title} line={event.description && <p className="break-words whitespace-pre-line">{event.description}</p>} />
      <RecordFacts>
        <PhoneFact label="When">{momentText(at, now)}</PhoneFact>
        <PhoneFact label="For">Everyone</PhoneFact>
      </RecordFacts>
    </RecordDetail>
  );
};
