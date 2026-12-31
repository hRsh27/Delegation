import { describe, expect, it } from 'vitest';
import type { TeamPerformanceRow, TeamScore } from '../../../api/exceptions';
import { countText, headNames, ringOf, scoreText, teamMessage } from './teamView';

const score = (filled: number, missed: number, open = 0): TeamScore => ({ filled, missed, open, completionPct: filled + missed ? (filled / (filled + missed)) * 100 : null, compliancePct: null });
const team: TeamPerformanceRow = {
  id: 'sales', name: 'Sales', heads: [{ userId: 'a', name: 'Asha', avatarUrl: null }, { userId: 'b', name: 'Bo', avatarUrl: null }],
  week: score(3, 1, 2), month: score(18, 6),
  people: [{ userId: 'c', name: 'Cy', avatarUrl: null, isHead: false, week: score(0, 0, 2), month: score(1, 1) }],
};

describe('team performance', () => {
  it('draws open checklists as pending but leaves them out of the figures', () => {
    expect(ringOf(team.week)).toEqual({ filled: 3, missed: 1, pending: 2 });
    expect(scoreText(team.week)).toBe('75%');
    expect(countText(team.week)).toBe('3 of 4 filled');
  });

  it('says when nothing has come due yet', () => {
    expect(countText(score(0, 0, 2))).toBe('2 still open');
    expect(countText(score(0, 0))).toBe('Nothing due');
    expect(scoreText(score(0, 0))).toBe('–');
  });

  it('writes the message for the head', () => {
    expect(headNames(team)).toBe('Asha, Bo');
    expect(teamMessage(team, { period: 'last', windows: { week: { from: '2026-12-21', to: '2026-12-27' }, month: { from: '2026-11-01', to: '2026-11-30' } } })).toBe(
      'Sales, checklist performance\nLast week (21 Dec to 27 Dec): 75%, 3 of 4 filled\nLast month (1 Nov to 30 Nov): 75%, 18 of 24 filled\n\nCy: week –, month 50%',
    );
  });
});
