import { memo, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ChevronDown, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, Button, IconChip, PANEL_CLASS, PriorityChip, RoleChip, StatusChip } from '../../../components';
import {
  entityTypeConfig, actionConfig, actionVerb, diffAuditLog, resolveEntityName, entityLink, buildFacts,
  snapshotStatus, snapshotPriority, formatClock, formatFullDateTime, formatRelative, SOURCE_CONFIG,
  type AuditIdResolvers,
} from './auditLogDisplay';
import type { AuditLog, AuditSource } from '../../../api/auditLogs';
import { AuditLogDiff, DiffChange, FactPill } from './AuditLogDiff';

const INLINE_CHANGES = 3;

const LINK_CLASS = 'font-semibold text-primary-700 dark:text-primary-300 hover:underline underline-offset-2 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40';

const SOURCE_TITLE: Partial<Record<AuditSource, string>> = {
  SYSTEM: 'Made by a scheduled job, not a person',
  WHATSAPP: 'Made through WhatsApp',
  MCP: 'Made by Claude through MCP',
};

const actorNameOf = (log: AuditLog) => {
  if (log.actorName && log.source !== 'SYSTEM') return log.actorName;
  if (log.actor) return [log.actor.firstName, log.actor.lastName].filter(Boolean).join(' ');
  return 'System';
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const expandLabel = (expanded: boolean, isChangeKind: boolean, hiddenCount: number, total: number) => {
  if (expanded) return 'Show fewer';
  if (isChangeKind) return `+${plural(hiddenCount, 'more change', 'more changes')}`;
  return `Show all ${total} details`;
};

export const AuditLogRow = memo(({ log, resolvers }: { log: AuditLog; resolvers?: AuditIdResolvers }) => {
  const [expanded, setExpanded] = useState(false);
  const entity = entityTypeConfig(log.entityType);
  const action = actionConfig(log.action);
  const rows = useMemo(() => diffAuditLog(log.before, log.after, resolvers), [log.before, log.after, resolvers]);
  const name = useMemo(() => resolveEntityName(log, rows), [log, rows]);
  const facts = useMemo(() => buildFacts(rows), [rows]);
  const status = snapshotStatus(log);
  const priority = snapshotPriority(log);
  const link = entityLink(log);

  const actorName = actorNameOf(log);
  const shownName = name.isId ? name.text : `'${name.text}'`;
  const source = log.source ? SOURCE_CONFIG[log.source] : undefined;
  const showSource = !!source && log.source !== 'APP';

  const isDelete = log.action === 'DELETE';
  const isOneSided = !isDelete && (log.before === null || log.after === null);
  const isChangeKind = !isDelete && !isOneSided;

  const hiddenCount = isChangeKind ? rows.length - INLINE_CHANGES : rows.length - facts.length;
  const canExpand = hiddenCount > 0;
  const relative = formatRelative(log.createdAt);

  const ActionIcon = action.icon;

  return (
    <article className="group/row flex items-stretch gap-3 pb-2 last:pb-0">
      <div className="flex shrink-0 flex-col items-center gap-1 pt-3">
        <span aria-hidden className={cn('flex size-8 items-center justify-center rounded-full text-white ring-4 ring-background', action.tone)}>
          <ActionIcon size={14} strokeWidth={2.5} />
        </span>
        <span aria-hidden className="w-0.5 flex-1 rounded-full bg-border group-last/row:hidden" />
      </div>

      <div className={cn(PANEL_CLASS, 'flex min-w-0 flex-1 flex-col gap-2 p-3 transition-colors duration-200 hover:border-border-hover sm:p-4')}>
        <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <div className="min-w-0 break-words text-sm font-display leading-snug text-text-secondary">
            <span className="inline-flex items-center gap-1.5 align-bottom">
              <Avatar name={actorName} size="xs" className="shadow-none" />
              <span className="font-semibold text-text">{actorName}</span>
            </span>{' '}
            {actionVerb(log.action)}{' '}
            <span className="font-medium text-text-muted">{entity.label}</span>{' '}
            {link ? (
              <Link to={link} className={LINK_CLASS} title="Open it">{shownName}</Link>
            ) : (
              <span className={cn('font-semibold text-text', name.isId && 'font-mono t-meta text-text-muted')} title={log.entityId}>{shownName}</span>
            )}
          </div>

          <span className="flex shrink-0 items-center gap-1.5 t-meta font-medium tabular-nums text-text-muted" title={formatFullDateTime(log.createdAt)}>
            <time dateTime={log.createdAt} className="font-semibold text-text-secondary">{formatClock(log.createdAt)}</time>
            {relative && (
              <>
                <span aria-hidden>&middot;</span>
                <span>{relative}</span>
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <IconChip icon={entity.icon} label={entity.label} tone="bg-primary-600" />
          <IconChip icon={action.icon} label={action.label} tone={action.tone} />
          {log.actor && log.source !== 'SYSTEM' && <RoleChip role={log.actor.role} />}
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
