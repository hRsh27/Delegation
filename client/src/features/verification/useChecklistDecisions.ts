import { useInfiniteQuery, useQuery, keepPreviousData } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { checklistDecisionApi, type ChecklistDecisionResult } from '../../api/checklistDecisions';
import { handleQueryRetry } from '../../lib/queryHelpers';
import { monthRange } from './decisionMonths';
import { DAY_MS } from './verificationModel';

export type { ChecklistDecision, ChecklistDecisionDay, ChecklistDecisionResult } from '../../api/checklistDecisions';

const DECISIONS_KEY = ['checklist-instances', 'decisions'] as const;
const DAY_PAGE_SIZE = 30;
const STALE_MS = 30_000;
const LATELY_DAYS = 7;
const LATELY_COUNT = 3;
const TODAY_LIMIT = 200;

const dayBefore = (day: string, days: number): string => new Date(Date.parse(day) - days * DAY_MS).toISOString().slice(0, 10);

/** The newest few approvals and send-backs of the last week. */
export const useLatelyDecidedQuery = (today: string) => {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...DECISIONS_KEY, 'lately', today],
    queryFn: () => checklistDecisionApi.list({ from: dayBefore(today, LATELY_DAYS), limit: LATELY_COUNT }).then((r) => r.data),
    enabled: !!token,
    retry: handleQueryRetry,
    placeholderData: keepPreviousData,
    staleTime: STALE_MS,
  });
};

/** How many different checklists were approved or sent back today. */
export const useCheckedTodayQuery = () => {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...DECISIONS_KEY, 'today'],
    queryFn: () => checklistDecisionApi.list({ limit: TODAY_LIMIT }).then((r) => new Set(r.data.map((d) => d.instanceId)).size),
    enabled: !!token,
    retry: handleQueryRetry,
    placeholderData: keepPreviousData,
    staleTime: STALE_MS,
  });
};

/** How many were approved and sent back on each day of a month. The decisions themselves load a day at a time. */
export const useDecisionMonthQuery = (month: string, enabled: boolean) => {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...DECISIONS_KEY, 'month', month],
    queryFn: () => checklistDecisionApi.list({ ...monthRange(month), limit: 1 }).then((r) => r.meta.days),
    enabled: !!token && enabled,
    retry: handleQueryRetry,
    staleTime: STALE_MS,
  });
};

/** One day's approvals and send-backs, newest first, a page at a time. */
export const useDecisionDayQuery = (day: string, result: ChecklistDecisionResult | undefined, enabled: boolean) => {
  const { token } = useAuth();
  return useInfiniteQuery({
    queryKey: [...DECISIONS_KEY, 'day', day, result ?? 'all'],
    queryFn: ({ pageParam }) => checklistDecisionApi.list({ from: day, to: day, result, page: pageParam, limit: DAY_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.hasNext ? last.meta.page + 1 : undefined),
    enabled: !!token && enabled,
    retry: handleQueryRetry,
    placeholderData: keepPreviousData,
    staleTime: STALE_MS,
  });
};
