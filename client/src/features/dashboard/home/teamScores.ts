import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { UNASSIGNED_ROW_ID, scoreApi, type MatrixParams, type ScoreReportRow } from '../../../api/scores';
import { handleQueryRetry } from '../../../lib/queryHelpers';
import { shiftDay } from '../../admin/analytics/analyticsDisplay';
import { useBiMatrix } from '../../admin/analytics/bi/useBiMatrix';
import { useAttentionPeople } from '../../attention/useAttention';
import { useOrgToday } from '../../checklist/useOrgToday';
import { useLeaveQuery } from '../../leave/hook';
import { phaseOf } from '../../leave/leaveDisplay';
import { windowFor } from '../scorePeriods';
import { personLine } from './personLine';

const WEEK_DAYS = 7;

export type TeamPeriod = 'day' | 'week' | 'month';
/** A team head sees people; those over every team see teams. */
export type TeamView = 'person' | 'department';

export interface TeamRow {
  id: string;
  name: string;
  /** What is late or left. */
  line: string;
  score: number | null;
}

const lowestFirst = (a: TeamRow, b: TeamRow) => (a.score ?? 101) - (b.score ?? 101) || a.name.localeCompare(b.name);

export const useTeamScores = (view: TeamView, period: TeamPeriod) => {
  const today = useOrgToday();
  const win = windowFor(period, 0, today);
  const to = win.to > today ? today : win.to;

  const report = useQuery({
    queryKey: ['scores', 'my-team', win.from, to],
    queryFn: () => scoreApi.report({ from: win.from, to }),
    retry: handleQueryRetry,
    staleTime: 30_000,
    refetchInterval: 3 * 60_000,
    refetchIntervalInBackground: false,
    placeholderData: (prev) => prev,
  });
  const { data: attention } = useAttentionPeople();
  const { data: leave } = useLeaveQuery();

  const rows = useMemo<TeamRow[]>(() => {
    const byId = new Map(attention?.map((p) => [p.userId, p]));
    const lineOf = (r: ScoreReportRow) => {
      if (view === 'person') return personLine(byId.get(r.id));
      return r.checklist.due ? `${r.checklist.done} of ${r.checklist.due} checklists done` : 'No checklists due';
    };
    return (view === 'person' ? report.data?.people : report.data?.departments ?? [])
      ?.filter((r) => r.id !== UNASSIGNED_ROW_ID && !r.left)
      .map((r) => ({ id: r.id, name: r.name, line: lineOf(r), score: r.overall ?? null }))
      .sort(lowestFirst) ?? [];
  }, [report.data, attention, view]);

  const total = report.data?.total;
  return {
    rows,
    score: total?.overall ?? null,
    done: total?.checklist.done ?? 0,
    due: total?.checklist.due ?? 0,
    away: new Set(leave?.filter((l) => l.status === 'APPROVED' && phaseOf(l, today) === 'now').map((l) => l.userId)).size,
    isPending: report.isPending,
    isError: report.isError && !report.data,
    updating: report.isPlaceholderData,
    refetch: report.refetch,
  };
};

/** Each row's score for each of the last seven days, today last. */
export const useTeamWeek = (view: TeamView) => {
  const today = useOrgToday();
  const params = useMemo<MatrixParams>(
    () => ({ from: shiftDay(today, 1 - WEEK_DAYS), to: today, view, period: 'day', rank: { module: 'all', measure: 'score', order: 'asc' } }),
    [today, view],
  );
  const { data } = useBiMatrix(params);
  return useMemo(() => ({
    days: data?.buckets.map((b) => b.from) ?? [],
    rows: (data?.rows ?? []).map((r) => ({ id: r.id, name: r.name, average: r.whole.overall, scores: r.cells.map((c) => c?.overall ?? null) })),
  }), [data]);
};
