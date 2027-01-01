import { Children, useId, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Combobox, DatePicker, DateRangePicker, Input, Textarea, TimePicker, type ComboboxOption, type DateRangeValue } from '../../../components';
import { clockText, dayText } from '../../../lib/dayText';
import { haptic } from '../../../lib/haptics';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { PhonePickRow } from '../../tasks/phone/form/PhonePickRow';
import { PhoneFormRow } from '../../tasks/phone/form/PhoneFormRow';
import { PhoneTextField } from '../../tasks/phone/form/PhoneTextField';
import { RowGroup } from '../../../components/form';

const Label = ({ id, label, optional }: { id?: string; label: string; optional?: boolean }) => (
  <span id={id} className="t-label max-sm:px-1 max-sm:t-meta max-sm:font-semibold max-sm:text-text-secondary">
    {label}{optional && <span className="font-normal"> (optional)</span>}
  </span>
);

/** A label over any control, for wide screens. */
export const FormBlock = ({ label, optional, children }: { label: string; optional?: boolean; children: ReactNode }) => {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex min-w-0 flex-col gap-1.5">
      <Label id={id} label={label} optional={optional} />
      {children}
    </div>
  );
};

export interface FormChoice<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
  tone?: string;
}

interface ChoiceButtonsProps<T extends string> {
  options: readonly FormChoice<T>[];
  value: T | null;
  onPick: (value: T) => void;
  disabled?: boolean;
  className?: string;
}

const CHOICE_COLUMNS: Record<number, string> = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-[repeat(4,auto)]' };

/** A few choices side by side, the picked one solid. From five on they wrap two by two. */
export const ChoiceButtons = <T extends string>({ options, value, onPick, disabled, className }: ChoiceButtonsProps<T>) => (
  <div className={cn('grid gap-2', CHOICE_COLUMNS[options.length] ?? 'grid-cols-2', className)}>
    {options.map(({ value: key, label: name, icon: Icon, tone }) => {
      const on = key === value;
      return (
        <button
          key={key}
          type="button"
          aria-pressed={on}
          disabled={disabled}
          onClick={() => { haptic('tap'); onPick(key); }}
          className={cn(
            'flex h-11 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-1.5 t-meta font-display font-semibold outline-none transition-[color,background-color,border-color,scale] duration-150 ease-out active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-50 sm:pointer-fine:h-10 sm:text-sm [-webkit-tap-highlight-color:transparent]',
            on ? 'border-transparent bg-primary-600 text-white' : 'border-border bg-surface text-text hover:border-border-hover',
          )}
        >
          {Icon && (
            <span aria-hidden="true" className={cn('flex size-5 shrink-0 items-center justify-center rounded-full text-white', on ? 'bg-white/20' : tone)}>
              <Icon className="size-3" />
            </span>
          )}
          <span className="truncate">{name}</span>
        </button>
      );
    })}
  </div>
);

interface FormChoicesProps<T extends string> extends ChoiceButtonsProps<T> {
  label: string;
  optional?: boolean;
}

/** `ChoiceButtons` under a label, for a form or a filter. */
export const FormChoices = <T extends string>({ label, optional, ...buttons }: FormChoicesProps<T>) => (
  <FormBlock label={label} optional={optional}>
    <ChoiceButtons {...buttons} />
  </FormBlock>
);

/** Rows in one white group on a phone; fields side by side on wider screens. */
export const FormRows = ({ children }: { children: ReactNode }) => {
  const isPhone = useIsPhone();
  if (isPhone) return <RowGroup>{children}</RowGroup>;
  return <div className={cn('grid gap-3', Children.toArray(children).length > 1 && 'grid-cols-2')}>{children}</div>;
};

interface FormTextProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  optional?: boolean;
  multiline?: boolean;
  maxLength?: number;
  error?: string;
}

export const FormText = ({ label, value, onChange, placeholder, optional, multiline = false, maxLength, error }: FormTextProps) => {
  const id = useId();
  const isPhone = useIsPhone();
  if (isPhone) {
    return (
      <RowGroup>
        <PhoneTextField
          label={optional ? `${label} (optional)` : label}
          value={value}
          error={error}
          maxLength={maxLength}
          placeholder={placeholder}
          enterKeyHint={multiline ? undefined : 'done'}
          onChange={(e) => onChange(multiline ? e.target.value : e.target.value.replace(/\n/g, ' '))}
        />
      </RowGroup>
    );
  }
  const name = optional ? <>{label} <span className="font-normal">(optional)</span></> : label;
  return multiline
    ? <Textarea id={id} label={name} rows={3} value={value} maxLength={maxLength} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    : <Input id={id} label={label} value={value} maxLength={maxLength} placeholder={placeholder} error={error} autoComplete="off" onChange={(e) => onChange(e.target.value)} />;
};

interface FormDateProps {
  label: string;
  value: Date | null;
  onChange: (value: Date | null) => void;
  optional?: boolean;
  placeholder?: string;
  minDate?: Date;
  disabled?: boolean;
  showTime?: boolean;
}

export const FormDate = ({ label, value, onChange, optional, placeholder, minDate, disabled, showTime }: FormDateProps) => {
  const isPhone = useIsPhone();
  const text = value && (showTime ? `${dayText(value)}, ${clockText(value)}` : dayText(value));
  if (isPhone) {
    return (
      <DatePicker
        title={label}
        value={value}
        onChange={onChange}
        minDate={minDate}
        disabled={disabled}
        showTime={showTime}
        trigger={<PhoneFormRow label={label} value={text} placeholder={placeholder ?? (optional ? 'Optional' : undefined)} disabled={disabled} />}
      />
    );
  }
  return (
    <FormBlock label={label} optional={optional}>
      <DatePicker value={value} onChange={onChange} minDate={minDate} disabled={disabled} showTime={showTime} placeholder={placeholder ?? 'Choose'} />
    </FormBlock>
  );
};

const USUAL_TIMES = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

interface FormTimeProps {
  label: string;
  /** A 24-hour time such as "18:30", or an empty string. */
  value: string;
  onChange: (value: string) => void;
}

export const FormTime = ({ label, value, onChange }: FormTimeProps) => {
  const isPhone = useIsPhone();
  const [hour, minute] = value.split(':').map(Number);
  if (isPhone) {
    return (
      <TimePicker
        label={label}
        value={value}
        onChange={onChange}
        quickTimes={USUAL_TIMES}
        trigger={<PhoneFormRow label={label} value={value && clockText(new Date(2000, 0, 1, hour, minute))} />}
      />
    );
  }
  return (
    <FormBlock label={label}>
      <TimePicker value={value} onChange={onChange} placeholder="Choose" />
    </FormBlock>
  );
};

interface FormDaysProps {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  minDate?: Date;
}

/** The first and the last day. A phone picks both in one go. */
export const FormDays = ({ value, onChange, minDate }: FormDaysProps) => {
  const isPhone = useIsPhone();
  const ends = [{ label: 'First day', day: value.from }, { label: 'Last day', day: value.to }];
  if (isPhone) {
    return (
      <>
        {ends.map(({ label, day }) => (
          <DateRangePicker
            key={label}
            hidePresets
            title="Choose the days"
            value={value}
            onChange={onChange}
            minDate={minDate}
            trigger={<PhoneFormRow label={label} value={day && dayText(day)} />}
          />
        ))}
      </>
    );
  }
  return (
    <>
      <FormDate label="First day" value={value.from} minDate={minDate} onChange={(from) => onChange({ from, to: from && value.to && value.to >= from ? value.to : from })} />
      <FormDate label="Last day" value={value.to} minDate={value.from ?? minDate} onChange={(to) => onChange({ from: value.from ?? to, to })} />
    </>
  );
};

interface FormPickProps {
  label: string;
  /** Heads the list on a phone, such as "Which team?". */
  title: string;
  /** The choice that means no filter, such as "All teams". */
  anyLabel: string;
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  searchPlaceholder?: string;
}

/** One from a list, or none. */
export const FormPick = ({ label, title, anyLabel, options, value, onChange, searchPlaceholder }: FormPickProps) => {
  const isPhone = useIsPhone();
  if (isPhone) {
    return <PhonePickRow label={label} title={title} placeholder={anyLabel} noneLabel={anyLabel} options={options} selected={value ? [value] : []} onChange={([id]) => onChange(id ?? '')} searchPlaceholder={searchPlaceholder} />;
  }
  return (
    <FormBlock label={label}>
      <Combobox label={label} value={value} onChange={onChange} options={options} emptyOptionLabel={anyLabel} placeholder={anyLabel} searchPlaceholder={searchPlaceholder} />
    </FormBlock>
  );
};

/** A quiet line about what saving will do. */
export const FormInfo = ({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) => (
  <p className="flex items-start gap-2 text-sm text-text-muted max-sm:px-1 [&_b]:font-semibold [&_b]:text-text">
    <Icon size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
    <span className="min-w-0">{children}</span>
  </p>
);
