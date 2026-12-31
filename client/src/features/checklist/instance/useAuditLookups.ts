import { useMemo } from 'react';
import { AUDIT_TEAM_ROLES } from '../../../api/auth';
import { useAuth } from '../../../context/AuthContext';
import { personOptions } from '../../../components/userMultiSelect/people';
import { departmentOptions } from '../../departments/departmentOptions';
import { useAssignableUsersQuery, useDepartmentsQuery, useStoresQuery } from '../hook';

/** The names and picker rows of stores, departments and people. Departments are for those who see every store. */
export const useAuditLookups = () => {
  const { user } = useAuth();
  const orgWide = user?.role === 'ADMIN' || user?.role === 'PC';
  const ownOnly = !user || !AUDIT_TEAM_ROLES.includes(user.role);
  const { data: stores } = useStoresQuery();
  const { data: people } = useAssignableUsersQuery();
  const { data: departments } = useDepartmentsQuery(orgWide);
  return useMemo(() => {
    const storeNames = new Map((stores ?? []).map((s) => [s.id, s.name]));
    const peopleNames = new Map((people ?? []).map((u) => [u.id, `${u.firstName} ${u.lastName ?? ''}`.trim()]));
    return {
      /** They see only the audits they fill, so there is no one to pick. */
      ownOnly,
      /** Admin and PC see every store's audits and may remove old ones. */
      orgWide,
      pending: !stores || !people,
      storeNames,
      peopleNames,
      departmentNames: new Map((departments ?? []).map((d) => [d.id, d.name])),
      storeOptions: Array.from(storeNames, ([value, label]) => ({ value, label })),
      personOptions: personOptions(people ?? []),
      departmentOptions: orgWide ? departmentOptions(departments ?? [], stores ?? []) : null,
    };
  }, [stores, people, departments, orgWide, ownOnly]);
};

export type AuditLookups = ReturnType<typeof useAuditLookups>;
