import { cn } from '@/lib/utils';
import { DatePicker } from '../../../../components';
import { dueClock, formatDay } from '../../../../components/dateTime/calendarCore';
import { PhoneFormRow } from './PhoneFormRow';

const WEEKDAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });

interface PhoneDueRowProps {
  value: Date | null;
  onChange: (due: Date | null) => void;
  minDate?: Date;
  disabled?: boolean;
  /** Its time has passed: shown in red. */
  late?: boolean;
  /** Said instead of the date, such as "Yesterday, 6:00 PM", or for a time that is already set without one. */
  text?: string;
  placeholder?: string;
}

export const PhoneDueRow = ({ value, onChange, minDate, disabled, late = false, text, placeholder }: PhoneDueRowProps) => (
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
        placeholder={placeholder}
        value={(value || text) && <span className={cn('tabular-nums', late && 'font-semibold text-alert dark:text-danger')}>{text ?? (value && `${WEEKDAY.format(value)} ${formatDay(value)}, ${dueClock(value)}`)}</span>}
      />
    )}
  />
);
