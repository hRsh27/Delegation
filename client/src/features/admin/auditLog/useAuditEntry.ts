import { useMemo } from 'react';
import {
  entityTypeConfig, actionConfig, diffAuditLog, resolveEntityName, entityLink, buildFacts,
  snapshotStatus, snapshotPriority, formatRelative, SOURCE_CONFIG, type AuditIdResolvers,
} from './auditLogDisplay';
import type { AuditLog } from '../../../api/auditLogs';

const actorNameOf = (log: AuditLog) => {
  if (log.actorName && log.source !== 'SYSTEM') return log.actorName;
  if (log.actor) return [log.actor.firstName, log.actor.lastName].filter(Boolean).join(' ');
  return 'System';
};

/** Everything one audit entry shows, worked out once and shared by the card and the list row. */
export const useAuditEntry = (log: AuditLog, resolvers?: AuditIdResolvers) => {
  const rows = useMemo(() => diffAuditLog(log.before, log.after, resolvers), [log.before, log.after, resolvers]);
  const name = useMemo(() => resolveEntityName(log, rows), [log, rows]);
  const facts = useMemo(() => buildFacts(rows), [rows]);
  const isDelete = log.action === 'DELETE';
  const isOneSided = !isDelete && (log.before === null || log.after === null);
  const source = log.source ? SOURCE_CONFIG[log.source] : undefined;
  return {
    rows,
    name,
    facts,
    entity: entityTypeConfig(log.entityType),
    action: actionConfig(log.action),
    status: snapshotStatus(log),
    priority: snapshotPriority(log),
    link: entityLink(log),
    actorName: actorNameOf(log),
    shownName: name.isId ? name.text : `'${name.text}'`,
    source,
    showSource: !!source && log.source !== 'APP',
    isDelete,
    isOneSided,
    isChangeKind: !isDelete && !isOneSided,
    relative: formatRelative(log.createdAt),
  };
};

export type AuditEntry = ReturnType<typeof useAuditEntry>;
