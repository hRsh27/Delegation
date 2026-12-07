import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { checklistNaPolicyApi, type NaPolicyPayload } from '../../../api/checklistNaPolicy';
import { errorMessage } from '../../../lib/queryHelpers';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const summary = ({ departmentIds, storeIds, naAllowed, naCommentRequired }: NaPolicyPayload): string => {
  const where = [
    departmentIds.length ? count(departmentIds.length, 'department', 'departments') : '',
    storeIds.length ? count(storeIds.length, 'store', 'stores') : '',
  ].filter(Boolean).join(' and ');
  if (naAllowed !== undefined) return `N/A ${naAllowed ? 'on' : 'off'} for ${where}`;
  return `${naCommentRequired ? 'Comment needed' : 'No comment needed'} for ${where}`;
};

export const useUpdateNaPolicyMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: NaPolicyPayload) => checklistNaPolicyApi.update(payload).then((r) => r.data),
    onSuccess: (_data, payload) => {
      void queryClient.invalidateQueries({ queryKey: ['departments'] });
      void queryClient.invalidateQueries({ queryKey: ['stores'] });
      void queryClient.invalidateQueries({ queryKey: ['checklist-instances'] });
      toast.success(summary(payload));
    },
    onError: (err) => toast.error(errorMessage(err, "Couldn't save the N/A rules")),
  });
};
