import { ApprovalStatusChip } from '../../components';
import type { ApprovalCounts } from '../../api/checklistInstances';

/** How many wait for this viewer, else how many wait for someone else, or that all are decided. */
export const PendingChip = ({ pending, withOthers }: Pick<ApprovalCounts, 'pending' | 'withOthers'>) => {
  if (pending > 0) return <ApprovalStatusChip status="PENDING" label={`${pending} pending`} />;
  if (withOthers > 0) return <ApprovalStatusChip status="PENDING" label={`${withOthers} with others`} title="Waiting for someone else to approve" />;
  return <ApprovalStatusChip status="APPROVED" label="Done" />;
};
