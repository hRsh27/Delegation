import { useNavigate } from 'react-router';
import { useSharedNow } from '../../../lib/useSharedNow';
import { useHolidaysQuery } from '../../admin/holidays/hook';
import { useEventsQuery } from '../../events/hook';
import { useLeaveQuery } from '../../leave/hook';
import { PhoneListRow, PhoneListSection } from '../../tasks/phone/PhoneListRow';
import { DateTile } from '../../workPage/RecordDetail';
import { comingUp } from './comingItems';

const SHOWN = 5;

/** The next days off, holidays and events. Nothing at all when there are none. */
export const ComingUp = ({ today }: { today: string }) => {
  const navigate = useNavigate();
  const now = useSharedNow();
  const { data: leave } = useLeaveQuery();
  const { data: holidays } = useHolidaysQuery(Number(today.slice(0, 4)));
  const { data: events } = useEventsQuery();
  const items = comingUp({ today, now, leave, holidays, events }).slice(0, SHOWN);
  if (!items.length) return null;
  return (
    <PhoneListSection title="Coming up">
      {items.map(({ id, date, title, line, to }) => (
        <PhoneListRow key={id} id={id} title={title} avatar={<DateTile date={date} on={date === today} />} onOpen={() => void navigate(to, { viewTransition: true })}>
          {line}
        </PhoneListRow>
      ))}
    </PhoneListSection>
  );
};
