import { useController, useFormContext } from 'react-hook-form';
import { AlarmClock, Plus } from 'lucide-react';
import { Button } from '../../../components';
import { TimePicker } from '../../../components/timePicker';
import { MAX_ALARM_TIMES, type SettingsFields } from './schema';

const SUGGESTED_TIMES = ['11:00', '16:00', '09:00', '13:00', '18:00'];

/** The times of day checklist alarms ring, one picker each. The server keeps them in order. */
export const AlarmTimesField = () => {
  const { control } = useFormContext<SettingsFields>();
  const { field, fieldState } = useController({ control, name: 'checklistAlarmTimes' });
  const times = field.value ?? [];
  const errors = [fieldState.error].flat();
  const message = errors.map((e) => e?.message ?? e?.root?.message).find(Boolean);

  const change = (index: number, time: string) => {
    const cleared = !time && times.length > 1;
    field.onChange(cleared ? times.filter((_, i) => i !== index) : times.map((t, i) => (i === index ? time : t)));
  };
  const add = () => field.onChange([...times, SUGGESTED_TIMES.find((t) => !times.includes(t))!]);

  return (
    <div role="group" aria-labelledby="alarm-times-label" className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-800 text-white dark:bg-primary-400">
          <AlarmClock size={16} strokeWidth={2.25} />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <span id="alarm-times-label" className="text-sm font-display font-semibold text-text">Checklist alarm times</span>
          <span className="t-meta text-text-muted">
            Phones ring at these times for every checklist that is open and not done. It applies to departments with Checklist alarms turned on.
          </span>
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:pl-11">
        {times.map((time, index) => (
          <li key={index}>
            <TimePicker prefix={`Alarm ${index + 1}`} value={time} onChange={(next) => change(index, next)} popover />
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:pl-11">
        <Button type="button" variant="outline" size="sm" className="pointer-coarse:h-11" onClick={add} disabled={times.length >= MAX_ALARM_TIMES}>
          <Plus size={14} aria-hidden />
          Add a time
        </Button>
        <span className="t-meta text-text-muted">Up to {MAX_ALARM_TIMES} a day. Clear a time to remove it.</span>
      </div>
      {message && <p role="alert" className="t-meta font-medium text-danger sm:pl-11">{message}</p>}
    </div>
  );
};
