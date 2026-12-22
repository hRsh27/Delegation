import { useMemo } from 'react';
import type { ChecklistResponseMode } from '../../../../api/checklistDefinitions';
import { useAssignableUsersQuery, useDepartmentsQuery } from '../../hook';
import { countText } from './countText';
import { peopleCount, splitByVisible, type StorePeople } from './useStorePeople';

type Counts = { people: number; departments: number; stores: number };

const COPIES: Record<ChecklistResponseMode, (c: Counts) => number> = {
  SHARED: (c) => Math.max(1, c.stores),
  PER_DEPARTMENT: (c) => c.departments,
  PER_USER: (c) => c.people,
};

const COPIES_TEXT: Record<ChecklistResponseMode, (copies: number, people: number) => string> = {
  SHARED: (copies, people) => `${countText(copies, 'copy', 'copies')} each time it comes round, one per store. ${countText(people, 'person', 'people')} can fill it, and the first to finish completes it for everyone.`,
  PER_DEPARTMENT: (copies) => `${countText(copies, 'copy', 'copies')} each time it comes round, one per department. People in a department share theirs.`,
  PER_USER: (copies) => `${countText(copies, 'copy', 'copies')} each time it comes round. Every person fills, submits and is reviewed on their own.`,
};

interface AssignSummaryInput {
  storeIds: string[];
  assigneeIds: string[];
  responseMode: ChecklistResponseMode;
  people: StorePeople;
}

/** Who is really assigned, who would be dropped on save, and how many copies that makes. */
export const useAssignSummary = ({ storeIds, assigneeIds, responseMode, people }: AssignSummaryInput) => {
  const storeUsers = useAssignableUsersQuery(undefined, undefined, storeIds);
  const { data: departments = [] } = useDepartmentsQuery();
  const { shown, hidden } = splitByVisible(assigneeIds, people.storePersonIds);
  const { hidden: gone } = splitByVisible(hidden, people.activePersonIds);
  const otherStore = hidden.length - gone.length;
  const hiddenMessage = [
    gone.length > 0 && `${peopleCount(gone.length)} left or ${gone.length === 1 ? 'was' : 'were'} deactivated`,
    otherStore > 0 && `${peopleCount(otherStore)} ${otherStore === 1 ? 'is' : 'are'} not in the selected stores`,
  ].filter(Boolean).join(', ') + '. Saving drops them.';

  const byDepartment = useMemo(() => {
    const picked = new Set(shown);
    const names = new Map(departments.map((d) => [d.id, d.name]));
    const groups = new Map<string, number>();
    for (const u of storeUsers.data ?? []) {
      if (!picked.has(u.id)) continue;
      const name = u.departmentId ? names.get(u.departmentId) ?? 'Other' : 'No department';
      groups.set(name, (groups.get(name) ?? 0) + 1);
    }
    return [...groups.entries()];
  }, [shown, storeUsers.data, departments]);

  const peopleTotal = shown.length;
  const copies = peopleTotal === 0 ? 0 : COPIES[responseMode]({ people: peopleTotal, departments: byDepartment.length, stores: storeIds.length });
  const copiesText = peopleTotal === 0 ? 'Pick people to see how many copies this makes.' : COPIES_TEXT[responseMode](copies, peopleTotal);

  return { shown, hidden, hiddenMessage, byDepartment, copies, copiesText, isPending: storeUsers.isPending };
};
