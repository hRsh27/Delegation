import type { ChecklistInstance } from '../../api/checklistInstances';

export interface StandIn {
  /** Who answered in place of the person it was given to. */
  names: string;
  /** Every answer is theirs, not only some. */
  all: boolean;
  /** Why the questions were waived, when a reason was given. */
  reason: string | null;
}

type StandInRun = Pick<ChecklistInstance, 'assigneeIds' | 'items' | 'submittedAt'>;

/** Someone else, such as Admin or PC, filled a run for the person it was given to. Null when that person filled it, or while it is still open. */
export const standInOf = (run: StandInRun): StandIn | null => {
  if (!run.submittedAt || run.assigneeIds.length === 0) return null;
  const answered = run.items.filter((item) => item.isDone && item.completedBy);
  const theirs = answered.filter((item) => !run.assigneeIds.includes(item.completedBy!));
  if (theirs.length === 0) return null;
  const names = [...new Set(theirs.map((item) => item.completedByName ?? 'someone else'))].slice(0, 2).join(' and ');
  return { names, all: theirs.length === answered.length, reason: theirs.find((item) => item.waiveReason)?.waiveReason ?? null };
};

export const standInLabel = ({ names, all }: StandIn): string => `${all ? 'Done' : 'Partly done'} by ${names}`;

/** Who filled a run, in one line: "Asha", or "Anil for Asha" when Anil stood in. */
export const filledByText = (run: StandInRun & Pick<ChecklistInstance, 'submittedByName'>, assigneeNames: readonly string[]): string => {
  const standIn = standInOf(run);
  const given = assigneeNames.slice(0, 2).join(' and ');
  if (!standIn) return run.submittedByName ?? assigneeNames[0] ?? 'Unassigned';
  if (!given) return standIn.names;
  return standIn.all ? `${standIn.names} for ${given}` : `${given}, partly ${standIn.names}`;
};
