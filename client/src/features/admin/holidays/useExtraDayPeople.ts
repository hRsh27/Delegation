import { useCallback, useMemo } from 'react';
import type { ExtraWorkingDay, ExtraWorkingDayScope } from '../../../api/extraWorkingDays';
import { departmentPickNames } from '../../departments/departmentPicks';
import { useAssignableUsersQuery, useDepartmentsQuery, useStoresQuery } from '../../tickets/hook';

const NAMES_SHOWN = 3;
const SCOPE_UNIT: Record<Exclude<ExtraWorkingDayScope, 'ALL'>, string> = { DEPARTMENT: 'teams', STORE: 'stores', PEOPLE: 'people' };

/** Names who works on an extra working day, such as "Everyone" or "Repairs and IT, Security". */
export const useExtraDayPeople = () => {
  const { data: departments } = useDepartmentsQuery();
  const { data: stores } = useStoresQuery();
  const { data: people } = useAssignableUsersQuery();
  const nameOf = useMemo(() => new Map<string, string>([
    ...(stores ?? []).map((s) => [s.id, s.name] as const),
    ...(people ?? []).map((u) => [u.id, `${u.firstName} ${u.lastName ?? ''}`.trim()] as const),
  ]), [stores, people]);

  return useCallback((day: ExtraWorkingDay) => {
    if (day.scope === 'ALL') return 'Everyone';
    const names = day.scope === 'DEPARTMENT' ? departmentPickNames(day.targetIds, departments ?? []) : day.targetIds.flatMap((id) => nameOf.get(id) ?? []);
    if (!names.length) return `${day.targetIds.length} ${SCOPE_UNIT[day.scope]}`;
    const more = names.length - NAMES_SHOWN;
    return more > 0 ? `${names.slice(0, NAMES_SHOWN).join(', ')} +${more} more` : names.join(', ');
  }, [departments, nameOf]);
};
