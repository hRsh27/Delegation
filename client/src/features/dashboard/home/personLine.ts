import type { PersonStatus } from '../../../api/exceptions';

const counted = (n: number, one: string, many = `${one}s`) => (n > 0 ? [`${n} ${n === 1 ? one : many}`] : []);

/** The two things most worth saying about someone's day. */
export const personLine = (p: PersonStatus | undefined): string => {
  if (!p) return 'Nothing late';
  const parts = [
    ...counted(p.missedRuns + p.draftRuns, 'checklist missed', 'checklists missed'),
    ...counted(p.overdueTickets, 'late ticket'),
    ...counted(p.overdueDelegations, 'late delegation'),
    ...counted(p.sentBackRuns, 'checklist to fix', 'checklists to fix'),
    ...counted(p.notStartedRuns + p.inProgressRuns + p.toSubmitRuns, 'checklist left', 'checklists left'),
  ];
  return parts.slice(0, 2).join(', ') || 'Nothing late';
};
