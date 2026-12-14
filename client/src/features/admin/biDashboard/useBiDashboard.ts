import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { leaveStatsApi } from '../../../api/leave';
import { reportApi } from '../../../api/reports';
import type { ExplorerView } from '../../../api/scores';
import { useAuth } from '../../../context/AuthContext';
import { handleQueryRetry } from '../../../lib/queryHelpers';
import { orgDayWindow } from '../../dashboard/scoreDrill';
import { useScoreExplorer } from '../../scores/useScoreExplorer';
import { useBiMatrix } from '../analytics/bi/useBiMatrix';
import { trendPeriodFor } from './biDashboardData';

export interface DayWindow { from: string; to: string }
export interface BiScope { storeId: string; departmentId: string }

const OPTIONS = { staleTime: 60_000, refetchOnWindowFocus: false, retry: handleQueryRetry, placeholderData: keepPreviousData } as const;

const filters = (scope: BiScope) => ({
  ...(scope.storeId ? { storeId: scope.storeId } : {}),
  ...(scope.departmentId ? { departmentId: scope.departmentId } : {}),
});

/** Scores for the picked store and department, split by department, store or person. */
export const useScopedExplorer = (win: DayWindow | null, scope: BiScope, view: ExplorerView, enabled = true) =>
  useScoreExplorer(win ? { from: win.from, to: win.to, view, ...filters(scope) } : null, enabled);

export const useScopedTrend = (win: DayWindow | null, scope: BiScope) =>
  useBiMatrix(win ? { from: win.from, to: win.to, view: 'department', period: trendPeriodFor(win.from, win.to), ...filters(scope) } : null);

export const useApprovalTat = (win: DayWindow | null, scope: BiScope) => {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['analytics', 'approval-tat', 'bi', win?.from, win?.to, scope.storeId, scope.departmentId] as const,
    queryFn: () => {
      const { start, end } = orgDayWindow(win!.from, win!.to);
      return reportApi.approvalTat(start, end, filters(scope));
    },
    ...OPTIONS,
    enabled: !!token && !!win,
  });
};

export const useLeaveStats = (win: DayWindow | null, scope: BiScope) => {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['leave', 'stats', win?.from, win?.to, scope.storeId, scope.departmentId] as const,
    queryFn: () => leaveStatsApi.get(win!.from, win!.to, filters(scope)),
    ...OPTIONS,
    enabled: !!token && !!win,
  });
};
