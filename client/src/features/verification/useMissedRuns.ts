import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { checklistMissedApi } from '../../api/checklistMissed';
import { handleQueryRetry } from '../../lib/queryHelpers';
import { monthRange } from './decisionMonths';

const MISSED_KEY = ['checklist-instances', 'missed'] as const;
const DAY_PAGE_SIZE = 30;
const STALE_MS = 60_000;

/** How many were missed on each day of a month. The runs themselves load a day at a time. */
export const useMissedMonthQuery = (month: string, enabled: boolean) => {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...MISSED_KEY, 'month', month],
    queryFn: () => checklistMissedApi.list({ ...monthRange(month), limit: 1 }).then((r) => r.meta.days),
    enabled: !!token && enabled,
    retry: handleQueryRetry,
    staleTime: STALE_MS,
  });
};

/** What was due on one day and never filled, a page at a time. */
export const useMissedDayQuery = (day: string, enabled: boolean) => {
  const { token } = useAuth();
  return useInfiniteQuery({
    queryKey: [...MISSED_KEY, 'day', day],
    queryFn: ({ pageParam }) => checklistMissedApi.list({ from: day, to: day, page: pageParam, limit: DAY_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.hasNext ? last.meta.page + 1 : undefined),
    enabled: !!token && enabled,
    retry: handleQueryRetry,
    staleTime: STALE_MS,
  });
};
