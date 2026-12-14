import { memo, useState } from 'react';
import { ChevronDown, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, IconChip, PANEL_CLASS, PriorityChip, RoleChip, StatusChip } from '../../../components';
import type { AuditIdResolvers } from './auditLogDisplay';
import type { AuditLog, AuditSource } from '../../../api/auditLogs';
import { AuditLogDiff, DiffChange, FactPill } from './AuditLogDiff';
import { ActionDot, AuditSentence, AuditTime } from './AuditEntryParts';
import { useAuditEntry } from './useAuditEntry';

const INLINE_CHANGES = 3;

const SOURCE_TITLE: Partial<Record<AuditSource, string>> = {
  SYSTEM: 'Made by a scheduled job, not a person',
  WHATSAPP: 'Made through WhatsApp',
  MCP: 'Made by Claude through MCP',
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const expandLabel = (expanded: boolean, isChangeKind: boolean, hiddenCount: number, total: number) => {
  if (expanded) return 'Show fewer';
  if (isChangeKind) return `+${plural(hiddenCount, 'more change', 'more changes')}`;
  return `Show all ${total} details`;
};

/** Card view: one panel per change on a timeline rail, with the first few field changes inline. */
export const AuditLogRow = memo(({ log, resolvers }: { log: AuditLog; resolvers?: AuditIdResolvers }) => {
  const [expanded, setExpanded] = useState(false);
  const entry = useAuditEntry(log, resolvers);
  const { rows, facts, entity, action, status, priority, source, showSource, isDelete, isOneSided, isChangeKind } = entry;

  const hiddenCount = isChangeKind ? rows.length - INLINE_CHANGES : rows.length - facts.length;
  const canExpand = hiddenCount > 0;

  return (
    <article className="group/row flex items-stretch gap-3 pb-2 last:pb-0">
      {/* Phones skip the rail so the card gets the full width; the action chip still names what happened. */}
      <div className="hidden shrink-0 flex-col items-center gap-1 pt-3 sm:flex">
        <span className="rounded-full ring-4 ring-background"><ActionDot entry={entry} /></span>
        <span aria-hidden className="w-0.5 flex-1 rounded-full bg-border group-last/row:hidden" />
      </div>

      <div className={cn(PANEL_CLASS, 'flex min-w-0 flex-1 flex-col gap-2 p-3 transition-colors duration-200 hover:border-border-hover sm:p-4')}>
        <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <AuditSentence log={log} entry={entry} />
          <AuditTime log={log} entry={entry} />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <IconChip icon={entity.icon} label={entity.label} tone="bg-primary-600" />
          <IconChip icon={action.icon} label={action.label} tone={action.tone} />
          {log.actor && log.source !== 'SYSTEM' && <span className="hidden sm:contents"><RoleChip role={log.actor.role} /></span>}
          {showSource && source && log.source && <IconChip icon={source.icon} label={source.label} tone={source.tone} title={SOURCE_TITLE[log.source as AuditSource]} />}
          {status && <StatusChip status={status} />}
          {priority && <PriorityChip meta={priority} />}
        </div>

        {isDelete && (
          <div className="flex flex-wrap items-center gap-1.5">
            <IconChip icon={Trash2} tone="bg-danger" label="Removed for good" labelClassName="text-danger" />
          </div>
        )}

        {isOneSided && !expanded && facts.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {facts.map((fact) => <FactPill key={fact.key} fact={fact} />)}
          </div>
        )}

        {isChangeKind && !expanded && rows.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {rows.slice(0, INLINE_CHANGES).map((row) => <DiffChange key={row.key} row={row} />)}
          </div>
        )}

        {isChangeKind && rows.length === 0 && log.action === 'UPDATE' && (
          <p className="t-meta font-medium text-text-muted">No field changes were recorded for this entry.</p>
        )}

        {expanded && <AuditLogDiff rows={rows} />}

        {canExpand && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="min-h-11 self-start px-2.5 font-bold text-primary-700 hover:text-primary-800 dark:text-primary-300 dark:hover:text-primary-200 sm:min-h-8"
          >
            {expandLabel(expanded, isChangeKind, hiddenCount, rows.length)}
            <ChevronDown size={14} strokeWidth={2.5} aria-hidden className={cn('transition-transform duration-200', expanded && 'rotate-180')} />
          </Button>
        )}
      </div>
    </article>
  );
});
AuditLogRow.displayName = 'AuditLogRow';
