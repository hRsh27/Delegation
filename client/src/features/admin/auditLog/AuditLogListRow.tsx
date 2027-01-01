import { memo, useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { displayValue, EMPTY_MARK, type AuditIdResolvers, type DiffRow, type FactRow } from './auditLogDisplay';
import type { AuditLog } from '../../../api/auditLogs';
import { AuditLogDiff } from './AuditLogDiff';
import { ActionDot, AuditSentence, AuditTime } from './AuditEntryParts';
import { useAuditEntry } from './useAuditEntry';
import { Collapse } from '../../../components/collapse';

const changeText = (row: DiffRow) => {
  if (row.before === EMPTY_MARK) return `${row.label}: ${displayValue(row.after)}`;
  if (row.after === EMPTY_MARK) return `${row.label}: ${displayValue(row.before)} removed`;
  return `${row.label}: ${displayValue(row.before)} → ${displayValue(row.after)}`;
};

const factText = (fact: FactRow) => `${fact.label}: ${displayValue(fact.value)}`;

/** List view: one dense line per change. The full field list opens under the row. */
export const AuditLogListRow = memo(({ log, resolvers }: { log: AuditLog; resolvers?: AuditIdResolvers }) => {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const entry = useAuditEntry(log, resolvers);
  const { rows, facts, isDelete, isChangeKind } = entry;

  const first = isChangeKind ? rows[0] && changeText(rows[0]) : facts[0] && factText(facts[0]);
  const shownCount = first ? 1 : 0;
  const more = rows.length - shownCount;
  const summary = isDelete ? 'Removed for good' : first;
  const canExpand = rows.length > 0;

  return (
    <li className="flex flex-col">
      <div className="flex items-start gap-3 px-3 py-2 sm:px-4">
        <span className="pt-0.5"><ActionDot entry={entry} size="sm" /></span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <AuditSentence log={log} entry={entry} className="line-clamp-2" />
          <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 t-meta text-text-muted">
            <span className="sm:hidden"><AuditTime log={log} entry={entry} showRelative={false} /></span>
            {summary && <span className="sm:hidden" aria-hidden>&middot;</span>}
            {summary && <span className={cn('line-clamp-1 min-w-0 flex-[1_1_0%] break-words sm:flex-initial', isDelete && 'font-semibold text-danger')}>{summary}</span>}
            {more > 0 && !expanded && <span className="shrink-0 font-semibold text-text-secondary">+{more}</span>}
          </span>
        </div>
        <span className="hidden pt-0.5 sm:block"><AuditTime log={log} entry={entry} /></span>
        {canExpand && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-controls={detailsId}
            aria-label={expanded ? 'Hide details' : 'Show details'}
            className="-my-1 -mr-1 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted outline-none transition-[color,background-color,border-color,scale] duration-150 hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 active:scale-[0.985] pointer-coarse:size-11"
          >
            <ChevronDown size={16} strokeWidth={2.5} aria-hidden className={cn('transition-transform duration-200 motion-reduce:transition-none', expanded && 'rotate-180')} />
          </button>
        )}
      </div>
      <Collapse lazy open={expanded} id={detailsId}>
        <div className="px-3 pb-3 sm:pr-4 sm:pl-14"><AuditLogDiff rows={rows} /></div>
      </Collapse>
    </li>
  );
});
AuditLogListRow.displayName = 'AuditLogListRow';
