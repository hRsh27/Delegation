import { describe, expect, it } from 'vitest';
import type { AdminUser } from '../../../api/admin';
import type { DesignationMatch } from './designationMatch';
import { occupationGroups } from './occupationPlan';

const person = (id: string, firstName: string, extra: Partial<AdminUser> = {}) => ({ id, firstName, lastName: null, departmentId: 'sales', ...extra }) as AdminUser;
const read = (sources: Parameters<typeof occupationGroups>[0]) =>
  occupationGroups(sources).map((g) => [g.title, g.people.map((p) => `${p.user.firstName}: ${p.suggested}`)]);
const occupationNames = new Map([['o1', 'Sadri Boys']]);
const people = [person('a', 'Zara'), person('b', 'Asha'), person('c', 'Mohan'), person('d', 'Ravi', { departmentId: null }), person('e', 'Dev', { occupationId: 'o1' })];
const suggestions = [
  { userId: 'a', occupation: 'Sales', checklists: ['Sale Assistant'] },
  { userId: 'b', occupation: 'Sales', checklists: ['Sale Assistant'] },
  { userId: 'c', occupation: null, checklists: [] },
  { userId: 'd', occupation: 'GRE', checklists: ['GRE'] },
];

describe('occupationGroups', () => {
  it('goes by checklists alone at first, leaving out people without a department or who have one', () => {
    expect(read({ people, suggestions, occupationNames, matches: null })).toEqual([
      ['Sales', ['Asha: Sales', 'Zara: Sales']],
      ['Choose for these people', ['Mohan: null']],
    ]);
  });

  it('puts the staff list first, doubtful names on top, and keeps an occupation already set', () => {
    const say = (occupation: string | null, sure = true): DesignationMatch => ({ occupation, sure, found: [{ name: 'x', occupation: occupation ?? 'Driver' }] });
    const matches = new Map([['a', say('Sales Assistant')], ['c', say('Driver', false)], ['e', say('Sales Assistant')]]);
    expect(read({ people, suggestions, occupationNames, matches })).toEqual([
      ['Check these names', ['Mohan: Driver']],
      ['Sales', ['Asha: Sales']],
      ['Sales Assistant', ['Zara: Sales Assistant']],
      ['Already have an occupation', ['Dev: Sadri Boys']],
    ]);
  });

  it('has nothing to ask when the staff list agrees', () => {
    const matches = new Map([['e', { occupation: 'sadri boys', sure: true, found: [{ name: 'Dev', occupation: 'sadri boys' }] }]]);
    expect(read({ people: [people[4]!], suggestions: [], occupationNames, matches })).toEqual([]);
  });
});
