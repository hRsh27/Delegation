import type { ChecklistInstance } from '../../../api/checklistInstances';

type Viewer = { id: string; role: string } | null | undefined;
type WaivableRun = Pick<ChecklistInstance, 'assigneeIds' | 'reviewerIds' | 'verificationStatus' | 'coordinatorRun'>;

const isHead = (user: NonNullable<Viewer>) => user.role === 'MANAGER' || user.role === 'SENIOR';

export const canWaiveRun = (user: Viewer, instance: WaivableRun): boolean => {
  if (!user) return false;
  if (instance.assigneeIds.includes(user.id)) return false;
  if (user.role === 'PC' && instance.coordinatorRun) return false;
  if (user.role === 'ADMIN' || user.role === 'PC') return true;
  return isHead(user) && instance.reviewerIds.includes(user.id)
    && (instance.verificationStatus === 'PENDING_APPROVAL' || instance.verificationStatus === 'REJECTED');
};

export const canCompleteAllRun = (user: Viewer, instance: WaivableRun, optedIn: boolean): boolean => {
  if (!user) return false;
  if (instance.assigneeIds.includes(user.id)) return false;
  if (instance.verificationStatus === 'APPROVED') return false;
  if (user.role === 'PC' && instance.coordinatorRun) return false;
  if (user.role === 'ADMIN' || user.role === 'PC') return true;
  return optedIn && instance.reviewerIds.includes(user.id);
};

export const canSelfCompleteAllRun = (user: Viewer, instance: Pick<ChecklistInstance, 'assigneeIds' | 'verificationStatus'>): boolean => {
  if (!user) return false;
  if (user.role !== 'ADMIN' && user.role !== 'PC') return false;
  if (!instance.assigneeIds.includes(user.id)) return false;
  return instance.verificationStatus === 'NOT_SUBMITTED' || instance.verificationStatus === 'REJECTED';
};
