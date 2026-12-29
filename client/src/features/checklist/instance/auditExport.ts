import { checklistInstanceApi, type AuditRunsFilter, type ChecklistInstance } from '../../../api/checklistInstances';
import { formatPeriodSpan, getInstanceView, runCadenceLabel, splitRunTitle } from '../checklistDisplay';
import { marksText } from '../pointsScore';
import { assigneeNames } from './assigneeNames';
import { finalMarks } from './finalMarks';

const EXPORT_HEADER = ['Audit', 'Period', 'Repeats', 'Store', 'Done by', 'Status', 'Marks', 'Out of', 'Score %', 'Sent in', 'Approved by'];

const APPROVAL: Partial<Record<ChecklistInstance['verificationStatus'], string>> = { PENDING_APPROVAL: 'Pending approval', REJECTED: 'Sent back' };

const statusText = (run: ChecklistInstance, now: number): string => {
  const { chipStatus, closed, draft } = getInstanceView(run, now);
  const approval = APPROVAL[run.verificationStatus];
  if (approval && run.submittedAt) return approval;
  if (chipStatus === 'completed') return 'Finished';
  if (closed) return 'Missed';
  if (draft) return 'Not submitted';
  return chipStatus === 'overdue' ? 'Overdue' : 'Not finished';
};

const sentInAt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });

const exportRow = (run: ChecklistInstance, storeNames: Map<string, string>, peopleNames: Map<string, string>, now: number) => {
  const marks = finalMarks(run, now);
  return [
    splitRunTitle(run.title).name, formatPeriodSpan(run), runCadenceLabel(run), storeNames.get(run.storeId) ?? '', assigneeNames(run.assigneeIds, peopleNames),
    statusText(run, now), marks ? Number(marksText(marks.earned)) : '', marks?.max ?? '', marks?.pct ?? '',
    run.submittedAt ? sentInAt.format(new Date(run.submittedAt)) : '', run.verifiedByName ?? '',
  ];
};

const EXPORT_PAGE = 200;

/** Every audit behind the current filters, page by page, as rows for a download. */
export const auditExportRows = async (filter: AuditRunsFilter, storeNames: Map<string, string>, peopleNames: Map<string, string>) => {
  const now = Date.now();
  const rows: ReturnType<typeof exportRow>[] = [];
  for (let page = 1; ; page += 1) {
    const { data, meta } = await checklistInstanceApi.getAuditRuns({ ...filter, page, limit: EXPORT_PAGE });
    rows.push(...data.map((run) => exportRow(run, storeNames, peopleNames, now)));
    if (!meta.hasNext || !data.length) return [EXPORT_HEADER, ...rows];
  }
};
