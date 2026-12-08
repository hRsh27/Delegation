import { CheckCircle2, ListChecks, TableProperties } from 'lucide-react';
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
  <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
    <section aria-labelledby="template-columns-title" className="flex flex-col gap-2">
      <h3 id="template-columns-title" className="flex items-center gap-1.5 t-card font-display font-bold text-text">
        <TableProperties size={15} aria-hidden className="text-text-muted" />
        Columns in the template
      </h3>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
        {TEMPLATE_COLUMNS.map((c, i) => (
          <li key={c.name} className="flex items-start gap-2">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted/60 t-meta font-semibold tabular-nums text-text-muted">
              {String.fromCharCode(65 + i)}
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="t-meta font-display font-bold text-text">{c.name}</span>
                <span className={cn('t-meta', c.required ? 'text-warning' : 'text-text-muted')}>{c.required ? 'Required' : 'Optional'}</span>
              </span>
              <span className="t-meta text-text-secondary">{c.help}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>

    <section aria-labelledby="template-types-title" className="flex flex-col gap-2 border-t border-border/60 pt-4">
      <h3 id="template-types-title" className="flex items-center gap-1.5 t-card font-display font-bold text-text">
        <ListChecks size={15} aria-hidden className="text-text-muted" />
        Question types for the Answer column
      </h3>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {ANSWER_TYPES.map((t, i) => (
          <li key={t.value} className="flex items-start gap-2 rounded-lg border border-border/70 p-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-500/10 text-primary-700 dark:bg-primary-400/15 dark:text-primary-200">
              <t.icon size={15} aria-hidden />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="t-meta font-display font-bold text-text">{t.sheetText}</span>
                {i === 0 && (
                  <span className="inline-flex items-center gap-1 t-meta text-success">
                    <CheckCircle2 size={12} aria-hidden /> Default
                  </span>
                )}
              </span>
              <span className="t-meta text-text-secondary">{t.hint}</span>
            </div>
          </li>
        ))}
      </ul>
      <p className="t-meta text-text-muted">{NOT_IN_SHEET}</p>
    </section>
  </div>
);
