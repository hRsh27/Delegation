import { useNavigate } from 'react-router';
import { dayText } from '../../lib/dayText';
import { PhoneListRow, PhoneListSection } from '../tasks/phone/PhoneListRow';
import { RoundIcon } from '../workPage/RecordDetail';
import { CALENDAR_KIND, type CalendarItem } from './calendarDisplay';

interface CalendarDayListProps {
  title: string;
  items: CalendarItem[];
  /** Says the day on each row, for a list that runs over several. */
  showDay?: boolean;
}

export const CalendarDayList = ({ title, items, showDay = false }: CalendarDayListProps) => {
  const navigate = useNavigate();
  return (
    <PhoneListSection title={title} count={items.length}>
      {items.map((item) => {
        const { icon, tone } = CALENDAR_KIND[item.kind];
        const when = [showDay && dayText(item.date), item.time].filter(Boolean).join(', ');
        return (
          <PhoneListRow key={item.id} id={item.id} title={item.title} avatar={<RoundIcon icon={icon} tone={tone} />} onOpen={() => void navigate(item.link, { viewTransition: true })}>
            <span className="tabular-nums">
              {[when, ...item.facts].filter(Boolean).join(' · ')}
              {item.completed && ' · done'}
              {item.late && <> · <span className="font-semibold text-alert dark:text-danger">{item.late}</span></>}
            </span>
          </PhoneListRow>
        );
      })}
    </PhoneListSection>
  );
};
