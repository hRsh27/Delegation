import type { AssignableUser } from '../../../../api/users';

const nameKey = (name: string) => name.trim().toLowerCase();

/** Everyone who has one of these occupations, whichever department keeps it. Same match as the server's loadPeopleByOccupation. */
export const peopleWith = <P extends Pick<AssignableUser, 'occupation' | 'role'>>(people: readonly P[], names: readonly string[]): P[] => {
  const wanted = new Set(names.map(nameKey));
  return people.filter((p) => p.occupation && p.role !== 'OWNER' && wanted.has(nameKey(p.occupation)));
};

export const hasOccupation = (names: readonly string[], name: string): boolean => names.some((n) => nameKey(n) === nameKey(name));
