import { useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { departmentOptions } from '../../departments/departmentOptions';
import { useAssignableUsersQuery, useDepartmentsQuery, useStoresQuery } from '../hook';

/** The names and picker rows of stores, departments and people. Departments are for those who see every store. */
export const useAuditLookups = () => {
  const { user } = useAuth();
  const orgWide = user?.role === 'ADMIN' || user?.role === 'PC';
  const { data: stores } = useStoresQuery();
  const { data: people } = useAssignableUsersQuery();
  const { data: departments } = useDepartmentsQuery(orgWide);
  return useMemo(() => {
    const storeNames = new Map((stores ?? []).map((s) => [s.id, s.name]));
    const peopleNames = new Map((people ?? []).map((u) => [u.id, `${u.firstName} ${u.lastName ?? ''}`.trim()]));
    return {
      pending: !stores || !people,
      storeNames,
      peopleNames,
      departmentNames: new Map((departments ?? []).map((d) => [d.id, d.name])),
      storeOptions: Array.from(storeNames, ([value, label]) => ({ value, label })),
      personOptions: Array.from(peopleNames, ([value, label]) => ({ value, label })),
      departmentOptions: orgWide ? departmentOptions(departments ?? [], stores ?? []) : null,
    };
  }, [stores, people, departments, orgWide]);
};

export type AuditLookups = ReturnType<typeof useAuditLookups>;
