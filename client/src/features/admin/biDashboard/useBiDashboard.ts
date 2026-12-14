import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { leaveStatsApi } from '../../../api/leave';
import { reportApi } from '../../../api/reports';
import { scoreApi } from '../../../api/scores';
import { useAuth } from '../../../context/AuthContext';
import { handleQueryRetry } from '../../../lib/queryHelpers';
import { orgDayWindow } from '../../dashboard/scoreDrill';
import { SCORE_QUERY_OPTIONS, scoreQuery } from '../../dashboard/scoreQueries';
import { trendPeriodFor } from './biDashboardData';

export interface DayWindow { from: string; to: string }

const OPTIONS = { staleTime: 60_000, refetchOnWindowFocus: false, retry: handleQueryRetry, placeholderData: keepPreviousData } as const;

export const useOrgScores = (win: DayWindow | null) => {
  const { token } = useAuth();
  return useQuery({ ...scoreQuery('org', undefined, win?.from ?? '', win?.to ?? ''), enabled: !!token && !!win, placeholderData: keepPreviousData });
};

export const useOrgTrend = (win: DayWindow | null) => {
  const { token } = useAuth();
  const period = win ? trendPeriodFor(win.from, win.to) : 'day';
  return useQuery({
    queryKey: ['scores', 'trend', 'org', period, win?.from, win?.to] as const,
    queryFn: () => scoreApi.trend({ scope: 'org', period, from: win!.from, to: win!.to }),
    ...SCORE_QUERY_OPTIONS,
    enabled: !!token && !!win,
    placeholderData: keepPreviousData,
  });
};

export const useStoreReport = (win: DayWindow | null) => {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['scores', 'report-stores', win?.from, win?.to] as const,
    queryFn: () => scoreApi.report({ from: win!.from, to: win!.to, stores: 'only' }).then((r) => r.stores),
    ...SCORE_QUERY_OPTIONS,
    enabled: !!token && !!win,
    placeholderData: keepPreviousData,
  });
};

export const useApprovalTat = (win: DayWindow | null) => {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['analytics', 'approval-tat', 'bi', win?.from, win?.to] as const,
    queryFn: () => {
      const { start, end } = orgDayWindow(win!.from, win!.to);
      return reportApi.approvalTat(start, end);
    },
    ...OPTIONS,
    enabled: !!token && !!win,
  });
};

export const useLeaveStats = (win: DayWindow | null) => {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['leave', 'stats', win?.from, win?.to] as const,
    queryFn: () => leaveStatsApi.get(win!.from, win!.to),
    ...OPTIONS,
    enabled: !!token && !!win,
  });
};
