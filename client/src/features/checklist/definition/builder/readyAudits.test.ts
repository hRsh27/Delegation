import { describe, expect, it } from 'vitest';
import { firstItemProblem, buildItemPayloads } from './builderModel';
import { readyAuditSnapshot } from './readyAudits';

describe('readyAuditSnapshot', () => {
  it('fills a daily audit with one team check per uniform', () => {
    const ready = readyAuditSnapshot('uniform', '2026-12-28')!;
    expect(ready).toMatchObject({ name: 'Uniform Audit', recurrence: 'DAILY', scoringMode: 'POINTS', opensTime: '09:30', cutoffTime: '23:59' });
    expect(ready.itemDrafts.map((d) => [d.label, d.accessories.length])).toEqual([
      ['Sadri Boys', 10], ['Saree Girls', 10], ['Coat Suit Boys', 10], ['Coat Suit Girls', 10], ['Security', 5], ['Housekeeping', 6],
    ]);
    for (const { accessories } of ready.itemDrafts) expect(new Set(accessories).size).toBe(accessories.length);
  });

  it('checks everyone in the uniform each question is named after, so no one has to be picked by hand', () => {
    const { itemDrafts } = readyAuditSnapshot('uniform', '2026-12-28')!;
    expect(firstItemProblem(itemDrafts, null)).toBeNull();
    const sent = buildItemPayloads(itemDrafts, [], null);
    expect(sent.map((item) => item.auditOccupations)).toEqual(itemDrafts.map((d) => [d.label]));
    expect(firstItemProblem(itemDrafts.map((d) => ({ ...d, auditOccupations: [] })), null)?.key).toBe(itemDrafts[0].key);
  });

  it('ignores an address it does not know', () => {
    expect(readyAuditSnapshot(null, '2026-12-28')).toBeNull();
    expect(readyAuditSnapshot('toString', '2026-12-28')).toBeNull();
  });
});
