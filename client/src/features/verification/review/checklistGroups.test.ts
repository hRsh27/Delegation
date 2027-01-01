import { describe, expect, it } from 'vitest';
import type { ApprovalBoardEntry } from '../../../api/checklistInstances';
import { checklistGroups, groupLine, type RunWork } from './checklistGroups';

const entry = (definitionId: string, approved: number, total: number, storeId = 's1') =>
  ({ definitionId, storeId, name: `Check ${definitionId}`, storeName: storeId === 's1' ? 'Solan' : 'Karol Bagh', approved, total }) as ApprovalBoardEntry;
const run = (id: string, definitionId: string) =>
  ({ id, title: `Check ${definitionId}`, storeId: 's1', row: { storeName: 'Solan', instance: { definitionId, storeId: 's1' } } }) as unknown as RunWork;

describe('checklistGroups', () => {
  it('puts runs under their checklist and parts the ones that are all approved', () => {
    const { waiting, allApproved, others } = checklistGroups([run('1', 'a'), run('2', 'a')], [entry('a', 26, 29), entry('b', 31, 31), entry('c', 4, 5)]);
    expect(waiting.map((g) => [g.name, g.runs.length, groupLine(g)])).toEqual([['Check a', 2, '2 waiting · 26 of 29 approved']]);
    expect(allApproved.map((g) => g.name)).toEqual(['Check b']);
    expect(others.map((g) => g.name)).toEqual(['Check c']);
  });

  it('says how many wait for someone else', () => {
    const { others } = checklistGroups([], [{ ...entry('a', 4, 6), withOthers: 2 }]);
    expect(others.map(groupLine)).toEqual(['2 with someone else · 4 of 6 approved']);
  });

  it('names the store only when there are several', () => {
    const { allApproved } = checklistGroups([], [entry('a', 1, 1), entry('a', 2, 2, 's2')]);
    expect(allApproved.map(groupLine)).toEqual(['Solan · 1 of 1 approved', 'Karol Bagh · 2 of 2 approved']);
  });
});
