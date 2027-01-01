import { useMemo } from 'react';
import type { AssignableUser } from '../../../api/users';
import type { ListOption } from '../../../components/dropdown/OptionList';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { useDepartmentsQuery } from '../hook';
import { personName } from './phoneTicketDisplay';

/** People as rows with a face, their name and their team. */
export const usePeopleOptions = (people: AssignableUser[] | undefined): ListOption[] => {
  const { data: departments } = useDepartmentsQuery();
  return useMemo(() => (people ?? []).map((person) => {
    const label = personName(person) ?? 'Someone';
    return {
      value: person.id,
      label,
      hint: departments?.find((d) => d.id === person.departmentId)?.name ?? person.occupation ?? undefined,
      lead: <PhoneAvatar name={label} />,
    };
  }), [people, departments]);
};
