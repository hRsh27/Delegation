import { SelectDropdown } from '../../../../components/dropdown/SelectDropdown';
import { cn } from '@/lib/utils';
import type { AnswerMode } from '../../../../api/checklistCreateImport';
import { ANSWER_TYPES, NOT_IN_SHEET, TEMPLATE_COLUMNS, parseOptions } from './answerTypes';

interface AnswerTypeSelectProps {
  value?: AnswerMode;
  onChange: (next: AnswerMode) => void;
  label: string;
  // Shown when there is no value: the picker then works as a "set all" action.
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

const OPTIONS = ANSWER_TYPES.map((t) => ({
  value: t.value,
  label: t.short,
  lead: <t.icon size={14} aria-hidden className="shrink-0 text-text-muted" />,
}));

export const AnswerTypeSelect = ({ value, onChange, label, placeholder, disabled = false, className }: AnswerTypeSelectProps) => (
  <div className={cn('w-40 shrink-0', className)}>
    <SelectDropdown<AnswerMode | ''>
      value={value ?? ''}
      onChange={(next) => { if (next) onChange(next); }}
      options={value ? OPTIONS : [{ value: '', label: placeholder ?? 'Set type' }, ...OPTIONS]}
      disabled={disabled}
      aria-label={label}
      label={label}
      align="end"
      triggerClassName="h-9 rounded-lg pointer-coarse:h-11"
    />
  </div>
);

interface ItemOptionsFieldProps {
  value: string;
  onChange: (text: string) => void;
  label: string;
  disabled?: boolean;
}

// The choices of a Multiple choice or Dropdown question, typed the same way as the sheet's Options column.
export const ItemOptionsField = ({ value, onChange, label, disabled = false }: ItemOptionsFieldProps) => {
  const options = parseOptions(value);
  const short = options.length < 2;
  return (
    <div className="flex w-full flex-col gap-1 sm:pl-11">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder="Options, separated by |   e.g. Clean | Dirty"
        aria-label={label}
        aria-invalid={short || undefined}
        className={cn(
          'h-9 w-full rounded-lg border bg-surface px-3 text-sm text-text outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary-500/30 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:h-11',
          short ? 'border-warning/60 focus-visible:border-warning' : 'border-border hover:border-border-hover focus-visible:border-primary-500',
        )}
      />
      <span className={cn('t-meta', short ? 'text-warning' : 'text-text-muted')}>
        {short ? 'Add at least two options.' : `${options.length} options: ${options.join(', ')}`}
      </span>
    </div>
  );
};

// What the template holds, so the popup and the sheet read the same.
export const TemplateGuide = () => (
  <section aria-labelledby="template-guide-title" className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-3 sm:p-4">
    <h3 id="template-guide-title" className="t-card font-display font-bold text-text">What goes in the sheet</h3>

    <div className="flex flex-col gap-1">
      <h4 className="t-meta font-display font-semibold text-text-secondary">Columns, in order</h4>
      <dl className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
        {TEMPLATE_COLUMNS.map((c) => (
          <div key={c.name} className="flex flex-col gap-0.5 border-b border-border/60 py-2">
            <dt className="flex items-center gap-1.5">
              <span className="t-meta font-display font-bold text-text">{c.name}</span>
              <span className={cn('t-meta', c.required ? 'text-warning' : 'text-text-muted')}>{c.required ? 'Required' : 'Optional'}</span>
            </dt>
            <dd className="t-meta text-text-secondary">{c.help}</dd>
          </div>
        ))}
      </dl>
    </div>

    <div className="flex flex-col gap-1">
      <h4 className="t-meta font-display font-semibold text-text-secondary">Question types for the Answer column</h4>
      <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
        {ANSWER_TYPES.map((t, i) => (
          <li key={t.value} className="flex items-start gap-2 border-b border-border/60 py-2">
            <span className="flex h-5 shrink-0 items-center text-text-muted">
              <t.icon size={14} aria-hidden />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="t-meta font-display font-bold text-text">{t.sheetText}</span>
                {i === 0 && <span className="t-meta text-success">Default</span>}
              </span>
              <span className="t-meta text-text-secondary">{t.hint}</span>
            </div>
          </li>
        ))}
      </ul>
      <p className="pt-1 t-meta text-text-muted">{NOT_IN_SHEET}</p>
    </div>
  </section>
);
