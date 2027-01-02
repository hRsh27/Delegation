import { CalendarOff, CalendarPlus, Pencil } from 'lucide-react';
import type { ExtraWorkingDay } from '../../../api/extraWorkingDays';
import type { Holiday } from '../../../api/holidays';
import { Button } from '../../../components';
import { halfHours, halfText, isHalfDay } from '../../../lib/dayPart';
import { dayFromKey, longDayText } from '../../../lib/dayText';
import { PHONE_ICON_BUTTON_CLASS } from '../../tasks/phone/phoneClasses';
import { PhoneFact } from '../../tasks/phone/PhoneFact';
import { RecordDetail, RecordFacts, RecordHead, useDetailBeside } from '../../workPage/RecordDetail';
import { countdownText, daysUntil } from './holidayDates';

const dayLine = (date: string, today: string) => {
  const diff = daysUntil(date, today);
  const day = `${longDayText(dayFromKey(date))} ${date.slice(0, 4)}`;
  return diff < 0 ? day : `${day}, ${countdownText(diff)}`;
};

interface HolidayDetailProps {
  holiday: Holiday;
  today: string;
  /** The teams that work that day. */
  teams: string;
  /** Where a half day splits. */
  halfDayTime: string;
  /** Left out for people who only read the list. */
  onEdit?: () => void;
  onRemove?: () => void;
  onLeave: () => void;
}

export const HolidayDetail = ({ holiday, today, teams, halfDayTime, onEdit, onRemove, onLeave }: HolidayDetailProps) => {
  const { dayPart } = holiday;
  const half = isHalfDay(dayPart) ? `${halfText(dayPart)}, ${halfHours(dayPart, halfDayTime)}` : null;
  const beside = useDetailBeside();
  return (
    <RecordDetail
      title="Holiday"
      description={holiday.name}
      onLeave={onLeave}
      action={onEdit && !beside && <button type="button" aria-label="Change holiday" onClick={onEdit} className={PHONE_ICON_BUTTON_CLASS}><Pencil size={18} aria-hidden="true" /></button>}
      footer={onEdit && onRemove && (
        <>
          <Button size="lg" variant="outline" className="min-w-0 flex-1 font-display" onClick={onRemove}>Remove</Button>
          {beside && <Button size="lg" variant="outline" className="min-w-0 flex-1 font-display" onClick={onEdit}>Edit</Button>}
        </>
      )}
    >
      <RecordHead status={{ label: half ? 'Half-day holiday' : 'Holiday', icon: CalendarOff, tone: 'bg-primary-600' }} title={holiday.name} line={dayLine(holiday.date, today)} />
      <RecordFacts>
        {half && <PhoneFact label="Off">{half.replace(/^./, (c) => c.toUpperCase())}</PhoneFact>}
        <PhoneFact label="Who is off">{teams ? 'Everyone else' : 'Everyone'}</PhoneFact>
        {teams && <PhoneFact label="Teams that work">{teams}</PhoneFact>}
        <PhoneFact label="Checklists">{half ? 'Skipped only when they fall fully in that half' : teams ? 'Only for the teams that work' : 'None are made'}</PhoneFact>
      </RecordFacts>
    </RecordDetail>
  );
};

interface ExtraDayDetailProps {
  day: ExtraWorkingDay;
  today: string;
  who: string;
  /** The holiday it falls on, if any. */
  holiday?: string;
  onRemove: () => void;
  onLeave: () => void;
}

export const ExtraDayDetail = ({ day, today, who, holiday, onRemove, onLeave }: ExtraDayDetailProps) => (
  <RecordDetail
    title="Extra working day"
    description={day.reason}
    onLeave={onLeave}
    footer={<Button size="lg" variant="outline" className="w-full font-display" onClick={onRemove}>Remove</Button>}
  >
    <RecordHead status={{ label: 'Extra working day', icon: CalendarPlus, tone: 'bg-success-strong' }} title={day.reason} line={dayLine(day.date, today)} />
    <RecordFacts>
      <PhoneFact label="Who works">{who}</PhoneFact>
      {holiday && <PhoneFact label="On a holiday">{holiday}</PhoneFact>}
      <PhoneFact label="Checklists">Made as on a normal day</PhoneFact>
    </RecordFacts>
  </RecordDetail>
);
