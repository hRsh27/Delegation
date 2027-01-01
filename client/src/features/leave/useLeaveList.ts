import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { LeaveEntry } from '../../api/leave';
import { useUrlText } from '../../lib/useUrlText';
import { readOneOf } from '../../lib/useUrlSync';
import { PHASE_LABEL, STATUS_FILTERS, STATUS_FILTER_OF, LEAVE_GROUPS, leaveGroupOf, phaseOf, type LeaveGroupKey, type LeavePhase, type StatusFilter } from './leaveDisplay';

const STATUS_KEYS = STATUS_FILTERS.map((s) => s.key);
const PHASES = Object.keys(PHASE_LABEL) as LeavePhase[];

export interface LeaveGroup {
  key: LeaveGroupKey;
  entries: LeaveEntry[];
}

/** The leave list after search and filters, split into its groups. The filters live in the address. */
export const useLeaveList = (all: readonly LeaveEntry[], today: string, ownTogether: boolean) => {
  const [params, setParams] = useSearchParams();
  const status: StatusFilter = readOneOf(params, 'status', STATUS_KEYS) ?? 'all';
  const phase = readOneOf(params, 'when', PHASES);
  const team = params.get('team') ?? '';

  const setParam = useCallback((key: string, value: string | null) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (value) next.set(key, value);
    else next.delete(key);
    return next;
  }, { replace: true }), [setParams]);
  const [search, setSearch] = useUrlText(params.get('q') ?? '', useCallback((text: string) => setParam('q', text.trim() || null), [setParam]));

  const clearFilters = useCallback(() => {
    setSearch('');
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const key of ['q', 'status', 'when', 'team']) next.delete(key);
      return next;
    }, { replace: true });
  }, [setParams, setSearch]);

  const teams = useMemo(() => {
    const names = new Map(all.flatMap((e) => (e.departmentId && e.departmentName ? [[e.departmentId, e.departmentName] as const] : [])));
    return [...names].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
  }, [all]);

  const { counts, groups, shown } = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const inScope = all.filter((e) => (!team || e.departmentId === team)
      && (!phase || phaseOf(e, today) === phase)
      && (!needle || [e.userName, e.departmentName, e.reason].some((v) => v?.toLowerCase().includes(needle))));
    const tally: Record<StatusFilter, number> = { all: inScope.length, pending: 0, approved: 0, declined: 0 };
    for (const e of inScope) tally[STATUS_FILTER_OF[e.status]] += 1;
    const visible = inScope.filter((e) => status === 'all' || STATUS_FILTER_OF[e.status] === status);

    const buckets = new Map<LeaveGroupKey, LeaveEntry[]>();
    for (const e of visible) {
      const key = leaveGroupOf(e, today, ownTogether);
      buckets.set(key, [...(buckets.get(key) ?? []), e]);
    }
    // What waited longest is decided first; the newest leave leads the past.
    buckets.get('decide')?.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    buckets.get('recent')?.reverse();
    if (ownTogether) buckets.get('mine')?.reverse();
    return {
      counts: tally,
      shown: visible.length,
      groups: LEAVE_GROUPS.flatMap((key): LeaveGroup[] => (buckets.has(key) ? [{ key, entries: buckets.get(key)! }] : [])),
    };
  }, [all, search, team, phase, status, today, ownTogether]);

  return {
    search, setSearch, status, phase, team, teams, counts, groups, shown, clearFilters,
    setStatus: (next: StatusFilter) => setParam('status', next === 'all' ? null : next),
    setPhase: (next: string) => setParam('when', next || null),
    setTeam: (next: string) => setParam('team', next || null),
    sheetCount: Number(!!team) + Number(!!phase),
  };
};
