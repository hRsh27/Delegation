import { memo } from 'react';
import { Link, useNavigate } from 'react-router';
import { cn } from '@/lib/utils';
import { NUM_CLASS, TABLE_FRAME_CLASS, TD_CLASS, TD_STICKY_CLASS, TH_CLASS, TH_CORNER_CLASS, TR_CLASS } from '../../../components/dataTable';
import type { ChecklistInstance } from '../../../api/checklistInstances';
import { formatDayMonth } from '../../../lib/dateFormat';
import { useSharedNow } from '../../../lib/useSharedNow';
import { computeRisk } from '../../verification/verificationModel';
import { issueLabel } from '../../verification/runFacts';
import { complianceToneClass, formatPeriodSpan, formatTimeOnly, splitRunTitle } from '../checklistDisplay';
import { orgDayKey } from '../orgTime';
import { filledByText, standInOf } from '../standIn';
import { marksText } from '../pointsScore';
import { assigneeNames } from './assigneeNames';
import { finalMarks } from './finalMarks';
import { RunStatusChips } from './RunStatusChips';

const sentDay = (run: ChecklistInstance) => (run.submittedAt ? orgDayKey(Date.parse(run.submittedAt)) : null);

/** Its due day, or the day it was sent in when that came first. Keep in step with the server's AUDIT_DAY. */
const auditDate = (run: ChecklistInstance) => {
  const sent = sentDay(run);
  return sent && sent < run.periodStart.slice(0, 10) ? formatDayMonth(new Date(run.submittedAt!)) : formatPeriodSpan(run, true);
};

const Row = memo(({ run, store, people }: { run: ChecklistInstance; store?: string; people: string }) => {
  const navigate = useNavigate();
  const now = useSharedNow();
  const href = `/checklists/${run.id}`;
  const marks = finalMarks(run, now);
  const sent = sentDay(run);
  const sentLater = sent !== null && sent >= run.periodEnd.slice(0, 10);
  const { answered, totalQuestions, ...risk } = computeRisk(run);
  const issue = run.submittedAt ? issueLabel(risk) : null;
  const checkedBy = run.verifiedAt && run.verificationStatus !== 'PENDING_APPROVAL' ? run.verifiedByName : null;
  return (
    <tr className={TR_CLASS} onClick={(e) => { if (!e.defaultPrevented) navigate(href, { viewTransition: true }); }}>
      <td className={cn(TD_CLASS, TD_STICKY_CLASS)}>
        <Link to={href} viewTransition data-view-key={run.id} className="line-clamp-2 rounded-sm t-card font-display font-semibold leading-snug text-text outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40">
          {splitRunTitle(run.title).name}
        </Link>
      </td>
      <td className={TD_CLASS}>{store}</td>
      <td className={cn(TD_CLASS, 'whitespace-nowrap font-display font-semibold text-text')}>{auditDate(run)}</td>
      <td className={cn(TD_CLASS, standInOf(run) && 'font-semibold text-vivid-purple-text')}><span className="line-clamp-2">{filledByText(run, [people])}</span></td>
      <td className={cn(TD_CLASS, 'whitespace-nowrap tabular-nums')}>{run.submittedAt ? formatTimeOnly(run.submittedAt) : '–'}{sentLater && <span className="block t-meta text-text-muted">{formatDayMonth(new Date(run.submittedAt!))}</span>}</td>
      <td className={cn(TD_CLASS, NUM_CLASS)}>{answered}/{totalQuestions}</td>
      <td className={cn(TD_CLASS, NUM_CLASS)}>{marks ? `${marksText(marks.earned)}/${marks.max}` : '–'}</td>
      <td className={cn(TD_CLASS, NUM_CLASS, 'font-display font-bold', marks?.pct != null && complianceToneClass(marks.pct))}>{marks?.pct != null ? `${marks.pct}%` : '–'}</td>
      <td className={cn(TD_CLASS, 'whitespace-nowrap', issue ? 'text-text' : 'text-text-muted')}>{issue ?? (marks && run.submittedAt ? 'None' : '–')}</td>
      <td className={TD_CLASS}><span className="flex flex-wrap gap-1.5"><RunStatusChips instance={run} now={now} lateShown={false} standInShown={false} /></span></td>
      <td className={TD_CLASS}><span className="line-clamp-2">{checkedBy ?? '–'}</span></td>
    </tr>
  );
});
Row.displayName = 'AuditRunsTableRow';

const COLUMNS: readonly { label: string; width: string; number?: boolean }[] = [
  { label: 'Audit', width: 'w-[12rem]' },
  { label: 'Store', width: 'w-[7rem]' },
  { label: 'Date', width: 'w-[6rem]' },
  { label: 'Person', width: 'w-[9rem]' },
  { label: 'Sent at', width: 'w-[6rem]' },
  { label: 'Filled', width: 'w-[5rem]', number: true },
  { label: 'Marks', width: 'w-[5rem]', number: true },
  { label: 'Score', width: 'w-[5rem]', number: true },
  { label: 'Issues', width: 'w-[8.5rem]' },
  { label: 'Status', width: 'w-[11rem]' },
  { label: 'Checked by', width: 'w-[7.5rem]' },
];

export const AuditRunsTable = ({ runs, storeNames, peopleNames }: { runs: ChecklistInstance[]; storeNames: Map<string, string>; peopleNames: Map<string, string> }) => (
  <div className={TABLE_FRAME_CLASS}>
    <table className="w-full min-w-[81rem] table-fixed border-collapse">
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
