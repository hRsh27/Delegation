import { cn } from '@/lib/utils';
import { ANSWER_TYPES, DEFAULT_ANSWER_TYPE, NOT_IN_SHEET, TEMPLATE_COLUMNS, type TemplateColumn } from './answerTypes';

// Phones get a chip per entry; from sm up each entry gets its one-line hint.
const ENTRY_CLASS = 'flex min-w-0 max-sm:items-center max-sm:rounded-full max-sm:border max-sm:border-border max-sm:px-2.5 max-sm:py-1 sm:flex-col sm:gap-0.5 sm:border-b sm:border-border/60 sm:py-2';
const LIST_CLASS = 'flex flex-wrap gap-1.5 sm:grid sm:gap-x-6 sm:gap-y-0';
const HINT_CLASS = 'hidden t-meta text-text-secondary sm:block';
const SUBHEAD_CLASS = 't-meta font-display font-semibold text-text-secondary';

/** Column chips on phones, column + hint rows from `sm` up. Red * marks a required column. */
export const SheetColumns = ({ columns }: { columns: readonly TemplateColumn[] }) => (
  <div className="flex flex-col gap-1.5">
    <h4 className={SUBHEAD_CLASS}>
      Columns <span className="font-normal text-text-muted">· <span className="text-warning">*</span> required</span>
    </h4>
    <dl className={cn(LIST_CLASS, 'sm:grid-cols-2')}>
      {columns.map((c) => (
        <div key={c.name} className={ENTRY_CLASS}>
          <dt className="t-meta font-display font-bold text-text">
            {c.name}
            {c.required && <span className="text-warning" aria-label="required">*</span>}
          </dt>
          <dd className={HINT_CLASS}>{c.help}</dd>
        </div>
      ))}
    </dl>
  </div>
);

// What the template holds, so the popup and the sheet read the same.
export const TemplateGuide = () => (
  <section aria-labelledby="template-guide-title" className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:gap-4 sm:p-4">
    <h3 id="template-guide-title" className="t-card font-display font-bold text-text">What goes in the sheet</h3>

    <SheetColumns columns={TEMPLATE_COLUMNS} />

    <div className="flex flex-col gap-1.5">
      <h4 className={SUBHEAD_CLASS}>
        Question types <span className="font-normal text-text-muted">· empty = {DEFAULT_ANSWER_TYPE.short}</span>
      </h4>
      <ul className={cn(LIST_CLASS, 'sm:grid-cols-2 lg:grid-cols-3')}>
        {ANSWER_TYPES.map((t) => (
          <li key={t.value} className={ENTRY_CLASS} title={t.sheetText}>
            <span className="t-meta font-display font-bold text-text">
              <span className="sm:hidden">{t.short}</span>
              <span className="hidden sm:inline">{t.sheetText}</span>
            </span>
            <span className={HINT_CLASS}>{t.hint}</span>
          </li>
        ))}
      </ul>
      <p className="t-meta text-text-muted">
        <span className="sm:hidden">{NOT_IN_SHEET.short}</span>
        <span className="hidden sm:inline">{NOT_IN_SHEET.full}</span>
      </p>
    </div>
  </section>
);
