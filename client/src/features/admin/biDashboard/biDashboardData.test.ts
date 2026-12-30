import { describe, expect, it } from 'vitest';
import type { ExplorerRow } from '../../../api/scores';
import { delta, parseModule, personOptions, rankRows, splitRank, trendPeriodFor, withWork } from './biDashboardData';

const block = (score: number | null, due: number) => ({ score, due });

const row = (id: string, overall: number | null, extra: Partial<ExplorerRow> = {}) =>
  ({
    id, name: id, kind: 'department', overall, totalDue: 5, rankable: true,
    checklist: block(overall, 5), ticket: block(null, 0), delegation: block(null, 0),
    ...extra,
  }) as ExplorerRow;

describe('trendPeriodFor', () => {
  it('picks days, weeks or months by span', () => {
    expect(trendPeriodFor('2026-12-01', '2026-12-31')).toBe('day');
    expect(trendPeriodFor('2026-10-01', '2026-12-31')).toBe('week');
    expect(trendPeriodFor('2026-01-01', '2026-12-31')).toBe('month');
  });
});

describe('delta', () => {
  it('is null when either side is missing', () => {
    expect(delta(80, null)).toBeNull();
    expect(delta(82.34, 80)).toBe(2.3);
  });
});

describe('rankRows', () => {
  it('drops rows without work or a score and sorts best first', () => {
    const rows = rankRows([row('a', 70), row('b', 90), row('c', null), row('d', 95, { totalDue: 0 }), row('e', 99, { left: true })]);
    expect(rows.map((r) => r.id)).toEqual(['b', 'a']);
  });
});

describe('rankRows by module', () => {
  it('ranks on the module score and leaves out rows with none of that module due', () => {
    const a = row('a', 90, { ticket: block(40, 3) as ExplorerRow['ticket'] });
    const b = row('b', 70, { ticket: block(80, 2) as ExplorerRow['ticket'] });
    const c = row('c', 99);
    expect(rankRows([a, b, c], undefined, 'ticket').map((r) => [r.id, r.score, r.due])).toEqual([['b', 80, 2], ['a', 40, 3]]);
  });
});

describe('parseModule', () => {
  it('falls back to every module for anything unknown', () => {
    expect(parseModule('ticket')).toBe('ticket');
    expect(parseModule('nope')).toBe('all');
    expect(parseModule(null)).toBe('all');
  });
});

describe('personOptions', () => {
  it('lists people with work, by name, with their designation and department under the name', () => {
    const rows = [row('Zed', 80, { departmentName: 'Sales' }), row('Amy', 70), row('Idle', null, { totalDue: 0 })];
    expect(personOptions(rows, new Map([['Zed', 'Cashier']]))).toEqual([
      { value: 'Amy', label: 'Amy', hint: undefined },
      { value: 'Zed', label: 'Zed', hint: 'Cashier · Sales' },
    ]);
  });
});

describe('splitRank', () => {
  it('never repeats a row in both lists', () => {
    const rows = rankRows([row('a', 90), row('b', 80), row('c', 70)]);
    const { top, bottom } = splitRank(rows, 2);
    expect(top.map((r) => r.id)).toEqual(['a', 'b']);
    expect(bottom.map((r) => r.id)).toEqual(['c']);
  });
});

describe('withWork', () => {
  it('counts rows with anything due', () => {
    expect(withWork([row('a', 80), row('b', null, { totalDue: 0 })])).toBe(1);
    expect(withWork(undefined)).toBe(0);
    expect(withWork([row('a', 80)], 'ticket')).toBe(0);
  });
});
