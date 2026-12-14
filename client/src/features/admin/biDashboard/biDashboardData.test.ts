import { describe, expect, it } from 'vitest';
import type { ExplorerRow } from '../../../api/scores';
import { delta, rankRows, splitRank, trendPeriodFor, withWork } from './biDashboardData';

const row = (id: string, overall: number | null, extra: Partial<ExplorerRow> = {}) =>
  ({ id, name: id, kind: 'department', overall, totalDue: 5, rankable: true, ...extra }) as ExplorerRow;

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
  });
});
