import { cn } from '@/lib/utils';
import { SHEET_ENTRY_CLASS, SHEET_HINT_CLASS, SHEET_LIST_CLASS, SHEET_SUBHEAD_CLASS, SheetColumns } from '../../../../components/importDialog';
import { ANSWER_TYPES, DEFAULT_ANSWER_TYPE, NOT_IN_SHEET, TEMPLATE_COLUMNS } from './answerTypes';

// What the template holds, so the popup and the sheet read the same.
export const TemplateGuide = () => (
  <section aria-labelledby="template-guide-title" className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:gap-4 sm:p-4">
    <h3 id="template-guide-title" className="t-card font-display font-bold text-text">What goes in the sheet</h3>

    <SheetColumns columns={TEMPLATE_COLUMNS} />

    <div className="flex flex-col gap-1.5">
      <h4 className={SHEET_SUBHEAD_CLASS}>
        Question types <span className="font-normal text-text-muted">· empty = {DEFAULT_ANSWER_TYPE.short}</span>
      </h4>
      <ul className={cn(SHEET_LIST_CLASS, 'sm:grid-cols-2 lg:grid-cols-3')}>
        {ANSWER_TYPES.map((t) => (
          <li key={t.value} className={SHEET_ENTRY_CLASS} title={t.sheetText}>
            <span className="t-meta font-display font-bold text-text">
              <span className="sm:hidden">{t.short}</span>
              <span className="hidden sm:inline">{t.sheetText}</span>
            </span>
            <span className={SHEET_HINT_CLASS}>{t.hint}</span>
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
