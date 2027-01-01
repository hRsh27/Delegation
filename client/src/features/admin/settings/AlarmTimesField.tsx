import { useController, useFormContext } from 'react-hook-form';
import { AlertCircle, Plus } from 'lucide-react';
import { FormActions, FormField, FormGroup } from '../../../components/form';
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
    <div className="flex flex-col gap-2">
      <FormGroup note={`Up to ${MAX_ALARM_TIMES} a day. Clear a time to remove it.`}>
        {times.map((time, index) => (
          <FormField key={index} label={`Alarm ${index + 1}`}>
            <TimePicker label={`Alarm ${index + 1}`} value={time} onChange={(next) => change(index, next)} />
          </FormField>
        ))}
        <FormActions actions={[{ label: 'Add a time', icon: Plus, onClick: add, disabled: times.length >= MAX_ALARM_TIMES }]} />
      </FormGroup>
      {message && <p role="alert" className="flex items-center gap-1.5 text-sm font-medium text-danger"><AlertCircle className="size-4 shrink-0" aria-hidden />{message}</p>}
    </div>
  );
};
