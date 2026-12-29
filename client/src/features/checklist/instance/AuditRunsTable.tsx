import { memo } from 'react';
import { Link, useNavigate } from 'react-router';
import { cn } from '@/lib/utils';
import { NUM_CLASS, TABLE_FRAME_CLASS, TD_CLASS, TD_STICKY_CLASS, TH_CLASS, TH_CORNER_CLASS, TR_CLASS } from '../../../components/dataTable';
import type { ChecklistInstance } from '../../../api/checklistInstances';
import { useSharedNow } from '../../../lib/useSharedNow';
import { complianceToneClass, formatPeriodSpan, runCadenceLabel, splitRunTitle } from '../checklistDisplay';
import { marksText } from '../pointsScore';
import { assigneeNames } from './assigneeNames';
import { finalMarks } from './finalMarks';
import { RunStatusChips } from './RunStatusChips';

const Row = memo(({ run, store, people }: { run: ChecklistInstance; store?: string; people: string }) => {
  const navigate = useNavigate();
  const now = useSharedNow();
  const href = `/checklists/${run.id}`;
  const marks = finalMarks(run, now);
  return (
    <tr className={TR_CLASS} onClick={(e) => { if (!e.defaultPrevented) navigate(href, { viewTransition: true }); }}>
      <td className={cn(TD_CLASS, TD_STICKY_CLASS)}>
        <Link to={href} viewTransition data-view-key={run.id} className="line-clamp-2 rounded-sm t-card font-display font-semibold leading-snug text-text outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40">
          {splitRunTitle(run.title).name}
        </Link>
      </td>
      <td className={cn(TD_CLASS, 'whitespace-nowrap')}>{formatPeriodSpan(run, true)}</td>
      <td className={cn(TD_CLASS, 'whitespace-nowrap')}>{runCadenceLabel(run)}</td>
      <td className={TD_CLASS}>{store}</td>
      <td className={TD_CLASS}><span className="line-clamp-2">{people}</span></td>
      <td className={cn(TD_CLASS, NUM_CLASS)}>{marks ? `${marksText(marks.earned)}/${marks.max}` : '-'}</td>
      <td className={cn(TD_CLASS, NUM_CLASS, 'font-display font-bold', marks?.pct != null && complianceToneClass(marks.pct))}>{marks?.pct != null ? `${marks.pct}%` : '-'}</td>
      <td className={TD_CLASS}><span className="flex flex-wrap gap-1.5"><RunStatusChips instance={run} now={now} lateShown={false} /></span></td>
    </tr>
  );
});
Row.displayName = 'AuditRunsTableRow';

const COLUMNS: readonly { label: string; width: string; number?: boolean }[] = [
  { label: 'Audit', width: 'w-[14rem]' },
  { label: 'Date', width: 'w-[7rem]' },
  { label: 'Repeats', width: 'w-[7rem]' },
  { label: 'Store', width: 'w-[7rem]' },
  { label: 'Done by', width: 'w-[9rem]' },
  { label: 'Marks', width: 'w-[5rem]', number: true },
  { label: 'Score', width: 'w-[5rem]', number: true },
  { label: 'Status', width: 'w-[11rem]' },
];

export const AuditRunsTable = ({ runs, storeNames, peopleNames }: { runs: ChecklistInstance[]; storeNames: Map<string, string>; peopleNames: Map<string, string> }) => (
  <div className={TABLE_FRAME_CLASS}>
    <table className="w-full min-w-[65rem] table-fixed border-collapse">
      <caption className="sr-only">{runs.length} {runs.length === 1 ? 'audit' : 'audits'}</caption>
      <colgroup>{COLUMNS.map((c) => <col key={c.label} className={c.width} />)}</colgroup>
      <thead>
        <tr>
          {COLUMNS.map((c, i) => <th key={c.label} scope="col" className={cn(TH_CLASS, i === 0 && TH_CORNER_CLASS, c.number && 'text-right')}>{c.label}</th>)}
        </tr>
      </thead>
      <tbody>
        {runs.map((run) => <Row key={run.id} run={run} store={storeNames.get(run.storeId)} people={assigneeNames(run.assigneeIds, peopleNames)} />)}
      </tbody>
    </table>
  </div>
);
