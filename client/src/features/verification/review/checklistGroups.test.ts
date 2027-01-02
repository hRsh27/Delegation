import { describe, expect, it } from 'vitest';
import type { ApprovalBoardEntry } from '../../../api/checklistInstances';
import { boardFor, checklistGroups, groupLine, groupStatus, type RunWork } from './checklistGroups';

const entry = (definitionId: string, approved: number, total: number, storeId = 's1') =>
  ({ definitionId, storeId, name: `Check ${definitionId}`, storeName: storeId === 's1' ? 'Solan' : 'Karol Bagh', isVeryCritical: false, approved, total }) as ApprovalBoardEntry;
const run = (id: string, definitionId: string) =>
  ({ id, title: `Check ${definitionId}`, storeId: 's1', row: { storeName: 'Solan', instance: { definitionId, storeId: 's1' } } }) as unknown as RunWork;

describe('checklistGroups', () => {
  it('puts runs under their checklist and parts the ones that are all approved', () => {
    const { waiting, allApproved, others } = checklistGroups([run('1', 'a'), run('2', 'a')], [entry('a', 26, 29), entry('b', 31, 31), entry('c', 4, 5)]);
    expect(waiting.map((g) => [g.name, g.runs.length, groupLine(g)])).toEqual([['Check a', 2, '2 waiting · 26 of 29 approved']]);
    expect(allApproved.map((g) => g.name)).toEqual(['Check b']);
    expect(others.map((g) => g.name)).toEqual(['Check c']);
  });

  it('puts very critical work first, even with less waiting', () => {
    const { waiting } = checklistGroups([run('1', 'a'), run('2', 'a'), run('3', 'z')], [entry('a', 1, 3), { ...entry('z', 1, 2), isVeryCritical: true }]);
    expect(waiting.map((g) => g.name)).toEqual(['Check z', 'Check a']);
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

describe('boardFor', () => {
  const board = [entry('a', 1, 2), entry('b', 1, 1)];

  it('finds a checklist by its name or by a run in it, and a filter keeps only the waiting ones', () => {
    const names = (list: readonly ApprovalBoardEntry[]) => list.map((e) => e.definitionId);
    expect(names(boardFor(board, [], '', false))).toEqual(['a', 'b']);
    expect(names(boardFor(board, [run('1', 'a')], 'ravi', false))).toEqual(['a']);
    expect(names(boardFor(board, [], 'CHECK B', false))).toEqual(['b']);
    expect(names(boardFor(board, [run('1', 'a')], 'check', true))).toEqual(['a']);
  });
});

describe('groupStatus', () => {
  it('says what is still open before it says done', () => {
    const { waiting, allApproved, others } = checklistGroups([run('1', 'a')], [entry('a', 1, 3), entry('b', 1, 1), { ...entry('c', 1, 2), sentBack: 1 }]);
    expect([...waiting, ...others, ...allApproved].map((g) => groupStatus(g).label)).toEqual(['1 waiting', '1 sent back', 'Done']);
  });
});
