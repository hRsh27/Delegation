import { describe, expect, it } from 'vitest';
import { acrossModules, moduleOverall, numbersFor } from './scoreMetrics';
import type { Scores } from '../../api/scores';

const none = { score: null, completionPct: null, compliancePct: null, onTimePct: null, due: 0, done: 0, closed: 0, completed: 0, onTime: 0, late: 0, overdue: 0, missed: 0 };
const scores = (checklist: object) => ({ checklist: { ...none, ...checklist }, ticket: none, delegation: none }) as unknown as Scores;

describe('a person with no checklist due', () => {
  it('has compliance when their uniform was checked', () => {
    const checked = scores({ compliancePct: 50, timesChecked: 1 });
    expect(moduleOverall(checked, 'checklist')).toBe(50);
    expect(acrossModules(checked)).toMatchObject({ due: 0, completion: null, compliance: 50 });
    expect(numbersFor(checked, 'checklist')).toMatchObject({ hasData: true, completionNote: 'No checklists due' });
  });

  it('has nothing to show when nobody checked them', () => {
    expect(moduleOverall(scores({}), 'checklist')).toBeNull();
    expect(numbersFor(scores({}), 'checklist').hasData).toBe(false);
  });
});
