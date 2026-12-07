import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { accessRequestApi, type ApproveAccessPayload } from '../../../api/accessRequests';
import { handleQueryRetry } from '../../../lib/queryHelpers';

export const ACCESS_REQUEST_KEY = ['access-requests'] as const;

const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

export const usePendingAccessRequests = (enabled: boolean) =>
  useQuery({
    queryKey: [...ACCESS_REQUEST_KEY, 'PENDING'],
    queryFn: () => accessRequestApi.list('PENDING').then((r) => r.data),
    enabled,
    retry: handleQueryRetry,
    staleTime: 60_000,
  });

const useRefreshAfterDecision = () => {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ACCESS_REQUEST_KEY });
    void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    void queryClient.invalidateQueries({ queryKey: ['assignable-users'] });
  };
};

export const useApproveAccessMutation = () => {
  const refresh = useRefreshAfterDecision();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ApproveAccessPayload }) => accessRequestApi.approve(id, payload),
    onSuccess: () => {
      toast.success('Account created. They can sign in now.');
      refresh();
    },
    onError: (err) => toast.error(errorText(err, 'Could not approve the request.')),
  });
};

export const useDeclineAccessMutation = () => {
  const refresh = useRefreshAfterDecision();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) => accessRequestApi.decline(id, note),
    onSuccess: () => {
      toast.success('Request declined.');
      refresh();
    },
    onError: (err) => toast.error(errorText(err, 'Could not decline the request.')),
  });
};
