import { useMemo } from 'react';
import { toDateParam } from '../../admin/analytics/analyticsDisplay';
import { useAuditBoardQuery } from '../hook';
import { lastDays } from '../instance/useAuditHistoryFilters';
import { auditScoresById, type AuditScores } from './auditScores';

const NONE: ReadonlyMap<string, AuditScores> = new Map();

/** Each audit's scores over the days Audit history opens on, so both pages show the same figures. Undefined while loading. */
export const useAuditScores = (storeId: string, enabled: boolean): ReadonlyMap<string, AuditScores> | undefined => {
  const filter = useMemo(() => {
    const { from, to } = lastDays();
    return { from: from ? toDateParam(from) : undefined, to: to ? toDateParam(to) : undefined, storeId: storeId || undefined };
  }, [storeId]);
  const { data, isError, isPlaceholderData } = useAuditBoardQuery(filter, { enabled });
  return useMemo(() => {
    if (isError && !data) return NONE;
    return data && !isPlaceholderData ? auditScoresById(data) : undefined;
  }, [data, isError, isPlaceholderData]);
};
