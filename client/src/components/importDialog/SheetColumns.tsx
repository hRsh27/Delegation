import { cn } from '@/lib/utils';

export interface SheetColumn {
  /** Exactly the header the server reads. */
  name: string;
  required: boolean;
  help: string;
}

// Phones get a chip per entry; from sm up each entry gets its one-line hint.
export const SHEET_ENTRY_CLASS = 'flex min-w-0 max-sm:items-center max-sm:rounded-full max-sm:border max-sm:border-border max-sm:px-2.5 max-sm:py-1 sm:flex-col sm:gap-0.5 sm:border-b sm:border-border/60 sm:py-2';
export const SHEET_LIST_CLASS = 'flex flex-wrap gap-1.5 sm:grid sm:gap-x-6 sm:gap-y-0';
export const SHEET_HINT_CLASS = 'hidden t-meta text-text-secondary sm:block';
export const SHEET_SUBHEAD_CLASS = 't-meta font-display font-semibold text-text-secondary';

/** Column chips on phones, column + hint rows from `sm` up. Red * marks a required column. */
export const SheetColumns = ({ columns }: { columns: readonly SheetColumn[] }) => (
  <div className="flex flex-col gap-1.5">
    <h4 className={SHEET_SUBHEAD_CLASS}>
      Columns <span className="font-normal text-text-muted">· <span className="text-warning">*</span> required</span>
    </h4>
    <dl className={cn(SHEET_LIST_CLASS, 'sm:grid-cols-2')}>
      {columns.map((c) => (
        <div key={c.name} className={SHEET_ENTRY_CLASS}>
          <dt className="t-meta font-display font-bold text-text">
            {c.name}
            {c.required && <span className="text-warning" aria-label="required">*</span>}
          </dt>
          <dd className={SHEET_HINT_CLASS}>{c.help}</dd>
        </div>
      ))}
    </dl>
  </div>
);
