import { describe, expect, it } from 'vitest';
import type { AssignableUser } from '../../../../api/users';
import { hasOccupation, peopleWith } from './occupationPeople';

const people: (Pick<AssignableUser, 'occupation' | 'role'> & { id: string })[] = [
  { id: 'mohan', role: 'USER', occupation: 'Sadri Boys' },
  { id: 'neha', role: 'USER', occupation: 'saree girls' },
  { id: 'new', role: 'USER', occupation: null },
  { id: 'boss', role: 'OWNER', occupation: 'Sadri Boys' },
];

describe('people by occupation', () => {
  it('finds everyone with one of the names, whatever its capitals', () => {
    expect(peopleWith(people, ['sadri boys ', 'Saree Girls']).map((p) => p.id)).toEqual(['mohan', 'neha']);
    expect(peopleWith(people, [])).toEqual([]);
  });

  it('knows a name that is already picked', () => {
    expect(hasOccupation(['Security'], 'security')).toBe(true);
    expect(hasOccupation(['Security'], 'GRE')).toBe(false);
  });
});
