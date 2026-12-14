import { ArrowRight, CalendarDays, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EMPTY_MARK, displayValue, isDateText, valueTone, type DiffRow, type FactRow, type ValueTone } from './auditLogDisplay';

const TONE_PILL: Readonly<Record<ValueTone, string>> = {
  good: 'border-success/30 bg-success/10 text-success',
  bad: 'border-danger/30 bg-danger/10 text-danger',
  neutral: 'border-primary-500/25 bg-primary-500/10 text-primary-800 dark:bg-primary-500/15 dark:text-primary-200',
};

const TONE_ICON = { good: Check, bad: X } as const;

/** The value something has now: a coloured pill, with a tick, cross or calendar when that says more than the colour. */
const NewValue = ({ value }: { value: string }) => {
  const text = displayValue(value);
  if (value === EMPTY_MARK) return <span className="t-meta font-medium italic text-text-muted">{text}</span>;
  const tone = valueTone(text);
  const Icon = isDateText(text) ? CalendarDays : tone === 'neutral' ? null : TONE_ICON[tone];
  return (
    <span title={text} className={cn('inline-flex min-w-0 max-w-full items-center gap-1 rounded-full border py-0.5 pr-2.5 t-meta font-display font-bold sm:max-w-[18rem]', Icon ? 'pl-1.5' : 'pl-2.5', TONE_PILL[tone])}>
      {Icon && <Icon size={12} strokeWidth={2.75} aria-hidden className="shrink-0" />}
      <span className="truncate">{text}</span>
    </span>
  );
};

/** The value it had before: quiet struck-through text, so the eye lands on the new one. */
const OldValue = ({ value }: { value: string }) => (
  <span title={displayValue(value)} className="min-w-0 max-w-full truncate t-meta font-medium text-text-light line-through decoration-text-light/70 sm:max-w-[14rem]">
    {displayValue(value)}
  </span>
);

const ChangeValues = ({ row }: { row: DiffRow }) => {
  if (row.before === EMPTY_MARK) return <NewValue value={row.after} />;
  if (row.after === EMPTY_MARK) {
    return (
      <>
        <OldValue value={row.before} />
        <span className="t-meta font-semibold text-danger">removed</span>
      </>
    );
  }
  return (
    <>
      <OldValue value={row.before} />
      <ArrowRight size={12} strokeWidth={2.75} className="shrink-0 text-text-muted" aria-label="changed to" />
      <NewValue value={row.after} />
    </>
  );
};

const FieldLabel = ({ children }: { children: string }) => (
  <span className="t-meta font-display font-semibold text-text-secondary">{children}</span>
);

const INLINE_BOX = 'inline-flex min-w-0 max-w-full flex-wrap items-center gap-1.5 rounded-xl bg-surface-hover/70 py-1 pr-1.5 pl-2.5';

export const DiffChange = ({ row }: { row: DiffRow }) => (
  <div className={INLINE_BOX}>
    <FieldLabel>{row.label}</FieldLabel>
    <ChangeValues row={row} />
  </div>
);

export const FactPill = ({ fact }: { fact: FactRow }) => (
  <div className={INLINE_BOX}>
    <FieldLabel>{fact.label}</FieldLabel>
    <NewValue value={fact.value} />
  </div>
);

const DiffRowView = ({ row }: { row: DiffRow }) => (
  <div className="flex flex-col gap-1.5 px-3 py-2 sm:flex-row sm:items-center sm:gap-3">
    <span className="shrink-0 truncate t-meta font-display font-semibold text-text-secondary sm:w-40" title={row.label}>
      {row.label}
    </span>
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      <ChangeValues row={row} />
    </div>
  </div>
);

export const AuditLogDiff = ({ rows }: { rows: DiffRow[] }) => {
  if (rows.length === 0) {
    return <p className="px-1 t-meta font-medium text-text-muted">No field changes were recorded for this entry.</p>;
  }

  return (
    <div className="flex flex-col divide-y divide-border/50 overflow-hidden rounded-xl border border-border/60 bg-surface-hover/40">
      {rows.map((row) => <DiffRowView key={row.key} row={row} />)}
    </div>
  );
};
