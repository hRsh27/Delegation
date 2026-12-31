import { describe, expect, it } from 'vitest';
import type { WeeklyCell, WeeklyReport } from '../../../api/checklistInstances';
import { cellLabel, cellRingOf, dayRunsOf, groupByDepartment } from './fillMatrixState';

const cell = (over: Partial<WeeklyCell>): WeeklyCell => ({ date: '2026-12-31', state: 'done', runId: 'r1', done: 4, total: 4, compliance: null, ...over });

describe('fill matrix day', () => {
  it('counts the runs of a day that has several', () => {
    const some = cell({ state: 'partial', runId: null, done: 10, total: 20, runs: { filled: 3, missed: 1, open: 2 } });
    expect(cellRingOf(some)).toEqual({ filled: 3, missed: 1, pending: 2 });
    expect(cellLabel(some)).toBe('Some not filled');
  });

  it('does not call a run missed while it can still be filled', () => {
    expect(cellLabel(cell({ state: 'partial', runId: null, runs: { filled: 3, missed: 0, open: 2 } }))).toBe('Some still open');
  });

  it('shows how much of one open run is answered, and never as full before it is sent', () => {
    expect(cellRingOf(cell({ state: 'open', done: 1 }))).toEqual({ filled: 1, pending: 3, missed: 0 });
    expect(cellRingOf(cell({ state: 'open' }))).toEqual({ filled: 4, pending: 1, missed: 0 });
    expect(cellRingOf(cell({ state: 'missed', done: 3 }))).toEqual({ filled: 0, pending: 0, missed: 1 });
  });
});

describe('checklists by department', () => {
  const row = (departmentId: string, name: string, completed: number, missed: number, cells: WeeklyCell[] = []) =>
    ({ departmentId, departmentName: departmentId, definitionId: name, name, storeName: '', completed, missed, onTime: completed, open: 0, cells }) as unknown as WeeklyReport['rows'][number];

  it('keeps each department together, with runs of no single department last', () => {
    const rows = [row('shared', 'Audit prep', 0, 1), row('Sales', 'Opening', 9, 1), row('Accounts', 'Till count', 1, 1), row('Accounts', 'Opening', 2, 0)];
    const groups = groupByDepartment(rows, 'name');
    expect(groups.map((g) => [g.name, g.rows.length])).toEqual([['Accounts', 2], ['Sales', 1], ['shared', 1]]);
    expect(groups[0]?.total.completion).toBe(75);
    expect(groupByDepartment(rows, 'high').map((g) => g.name)).toEqual(['Sales', 'Accounts', 'shared']);
  });

  it("adds up a department's day", () => {
    const rows = [row('Accounts', 'Till count', 0, 0, [cell({ state: 'partial', runs: { filled: 3, missed: 1, open: 2 } })]), row('Accounts', 'Opening', 0, 0, [cell({ state: 'late' })])];
    expect(dayRunsOf(rows, '2026-12-31')).toEqual({ filled: 4, missed: 1, pending: 2 });
    expect(dayRunsOf(rows, '2026-12-30')).toEqual({ filled: 0, missed: 0, pending: 0 });
  });
});
