import { useState } from 'react';
import { Clock } from 'lucide-react';
import { Input, ToggleChip } from '../../../components';
import { MAX_TAT_HOURS, TAT_PRESETS } from './tatPresets';

interface TatHoursPickerProps {
  value: number | null;
  onChange: (hours: number | null) => void;
  disabled?: boolean;
  hint?: string;
}

export const TatHoursPicker = ({ value, onChange, disabled, hint }: TatHoursPickerProps) => {
  const isPreset = value !== null && TAT_PRESETS.some((p) => p.hours === value);
  const [typed, setTyped] = useState(value !== null && !isPreset ? String(value) : '');
  const typedNumber = Number(typed);
  const typedInvalid = typed !== '' && (!/^[0-9]+$/.test(typed) || typedNumber < 1 || typedNumber > MAX_TAT_HOURS);

  return (
    <div className="flex flex-col gap-2">
      <span className="inline-flex items-center gap-1.5 t-meta font-display font-semibold text-text-secondary">
        <Clock size={14} className="text-text-light" aria-hidden />
        Time to finish
      </span>
      <div role="radiogroup" aria-label="Time to finish" className="flex flex-wrap gap-1.5">
        {TAT_PRESETS.map((p) => (
          <ToggleChip
            key={p.hours}
            on={value === p.hours}
            disabled={disabled}
            onClick={() => { setTyped(''); onChange(p.hours); }}
          >
            {p.label}
          </ToggleChip>
        ))}
      </div>
      <Input
        inputMode="numeric"
        placeholder="Or type hours, e.g. 36"
        aria-label="Time to finish, in hours"
        value={typed}
        disabled={disabled}
        suffix={<span className="t-meta text-text-light">hours</span>}
        error={typedInvalid ? `Enter whole hours, 1 to ${MAX_TAT_HOURS}` : undefined}
        onChange={(e) => {
          const next = e.target.value.trim();
          setTyped(next);
          const n = Number(next);
          onChange(/^[0-9]+$/.test(next) && n >= 1 && n <= MAX_TAT_HOURS ? n : null);
        }}
      />
      {hint && <span className="t-meta text-text-muted">{hint}</span>}
    </div>
  );
};
