import { useCallback, useMemo } from 'react';
import type { AdminUser } from '../../../api/admin';
import { occupationNames } from '../../departments/occupations';
import { useDepartmentsQuery } from '../hook';

export const useOccupationNames = (): ReadonlyMap<string, string> => {
  const { data: departments } = useDepartmentsQuery();
  return useMemo(() => occupationNames(departments ?? []), [departments]);
};

/** Someone's designation by name, for lists of people that only carry its id. */
export const useOccupationOf = () => {
  const names = useOccupationNames();
  return useCallback((user: Pick<AdminUser, 'occupationId'>) => (user.occupationId ? names.get(user.occupationId) : undefined), [names]);
};
