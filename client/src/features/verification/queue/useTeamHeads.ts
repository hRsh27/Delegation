import { useMemo } from 'react';
import { isHeadRole } from '../../../lib/departmentHead';
import type { QueueLookups } from '../useChecklistQueue';

/** The name of the person who heads a team: its own manager, or the one of the team it reports to. */
export const useTeamHeads = ({ departments, people }: QueueLookups): ((teamId: string) => string | undefined) =>
  useMemo(() => {
    const parents = new Map(departments.map((d) => [d.id, d.parentId]));
    const heads = new Map<string, string>();
    for (const { name, role, departmentId } of people) {
      if (departmentId && isHeadRole(role) && (role === 'MANAGER' || !heads.has(departmentId))) heads.set(departmentId, name);
    }
    return (teamId) => heads.get(teamId) ?? heads.get(parents.get(teamId) ?? '');
  }, [departments, people]);
