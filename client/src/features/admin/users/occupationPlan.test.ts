import { describe, expect, it } from 'vitest';
import type { AdminUser } from '../../../api/admin';
import { groupBySuggestion, occupationBatches } from './occupationPlan';

const person = (id: string, firstName: string, departmentId: string | null = 'sales') => ({ id, firstName, lastName: null, departmentId }) as AdminUser;

describe('groupBySuggestion', () => {
  it('lists the known work A-Z and the rest last, leaving out people without a department', () => {
    const people = [person('a', 'Zara'), person('b', 'Asha'), person('c', 'Mohan'), person('d', 'Ravi', null)];
    const groups = groupBySuggestion(
      [
        { userId: 'c', occupation: null, checklists: [] },
        { userId: 'a', occupation: 'Sales', checklists: ['Sale Assistant'] },
        { userId: 'b', occupation: 'Sales', checklists: ['Sale Assistant'] },
        { userId: 'd', occupation: 'GRE', checklists: ['GRE'] },
        { userId: 'gone', occupation: 'GRE', checklists: ['GRE'] },
      ],
      new Map(people.map((p) => [p.id, p])),
    );
    expect(groups.map((g) => [g.suggested, g.people.map((p) => p.user.firstName)])).toEqual([['Sales', ['Asha', 'Zara']], [null, ['Mohan']]]);
  });
});

describe('occupationBatches', () => {
  it('saves each occupation once, in parts, and skips people left empty', () => {
    const chosen = [{ id: '1', occupation: 'GRE' }, { id: '2', occupation: '' }, { id: '3', occupation: 'Sales' }, { id: '4', occupation: 'GRE' }, { id: '5', occupation: 'GRE' }];
    expect(occupationBatches(chosen, 2)).toEqual([
      { occupation: 'GRE', ids: ['1', '4'] },
      { occupation: 'GRE', ids: ['5'] },
      { occupation: 'Sales', ids: ['3'] },
    ]);
  });
});
