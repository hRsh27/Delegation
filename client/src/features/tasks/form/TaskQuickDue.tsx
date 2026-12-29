import { useMemo } from 'react';
import { ToggleChip, type DateRangeValue } from '../../../components';

const dayAt = (addDays: number) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + addDays);
};

const OPTIONS = [
  { label: 'Today', days: 0 },
  { label: 'Tomorrow', days: 1 },
  { label: 'In 3 days', days: 3 },
  { label: 'Next week', days: 7 },
];

interface TaskQuickDueProps {
  value: DateRangeValue;
  onChange: (v: DateRangeValue) => void;
}

export const TaskQuickDue = ({ value, onChange }: TaskQuickDueProps) => {
  const options = useMemo(() => OPTIONS.map((o) => ({ label: o.label, date: dayAt(o.days) })), []);

  return (
    // One even row on a phone, so the last day never drops onto a line of its own.
    <div className="grid grid-flow-col auto-cols-fr gap-1.5 max-[359px]:auto-cols-auto max-[359px]:gap-1 sm:flex sm:flex-wrap" role="group" aria-label="Quick due days">
      {options.map(({ label, date }) => (
        <ToggleChip
          key={label}
          on={!!value.to && value.to.toDateString() === date.toDateString()}
          onClick={() => onChange({ from: value.from && value.from > date ? null : value.from, to: date })}
          className="min-w-0 justify-center whitespace-nowrap px-2 max-[359px]:px-1.5 sm:px-3"
        >
          {label}
        </ToggleChip>
      ))}
    </div>
  );
};
