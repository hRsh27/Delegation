import { useInfiniteQuery, useQuery, keepPreviousData } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { checklistDecisionApi } from '../../api/checklistDecisions';
import { handleQueryRetry } from '../../lib/queryHelpers';

export type { ChecklistDecision } from '../../api/checklistDecisions';

const DECISIONS_KEY = ['checklist-instances', 'decisions'] as const;
const HISTORY_PAGE_SIZE = 30;
const STALE_MS = 30_000;

export const useDecidedTodayQuery = (allowed = true) => {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...DECISIONS_KEY, 'today'],
    queryFn: () => checklistDecisionApi.list({ limit: 200 }).then((r) => r.data),
    enabled: !!token && allowed,
    retry: handleQueryRetry,
    placeholderData: keepPreviousData,
    staleTime: STALE_MS,
  });
};

/** Approvals and send-backs between two days, newest first, a page at a time. */
export const useApprovalHistoryQuery = ({ from, to }: { from: string; to: string }) => {
  const { token } = useAuth();
  return useInfiniteQuery({
    queryKey: [...DECISIONS_KEY, 'history', from, to],
    queryFn: ({ pageParam }) => checklistDecisionApi.list({ from, to, page: pageParam, limit: HISTORY_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.hasNext ? last.meta.page + 1 : undefined),
    enabled: !!token,
    retry: handleQueryRetry,
    placeholderData: keepPreviousData,
    staleTime: STALE_MS,
  });
};
