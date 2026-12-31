import { DatePicker } from '../../../../components';
import { dueClock, formatDay } from '../../../../components/dateTime/calendarCore';
import { PhoneFormRow } from './PhoneFormRow';

const WEEKDAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });

interface PhoneDueRowProps {
  value: Date | null;
  onChange: (due: Date | null) => void;
  minDate?: Date;
  disabled?: boolean;
}

export const PhoneDueRow = ({ value, onChange, minDate, disabled }: PhoneDueRowProps) => (
  <DatePicker
    due
    plain
    commitOnClose
    title="When is it due?"
    value={value}
    onChange={onChange}
    minDate={minDate}
    disabled={disabled}
    trigger={(
      <PhoneFormRow
        label="Due"
        disabled={disabled}
        value={value && <span className="tabular-nums">{WEEKDAY.format(value)} {formatDay(value)}, {dueClock(value)}</span>}
      />
    )}
  />
);
