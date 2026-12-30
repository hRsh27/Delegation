import { describe, expect, it } from 'vitest';
import type { ChecklistInstanceItem } from '../../../../api/checklistInstances';
import { finishesOnMarks } from '../../pointsScore';
import { checkGroupsOf } from './checkGroups';

type Gender = 'MALE' | 'FEMALE' | null;
const person = (id: string, gender: Gender, ticks: Record<string, boolean>, extra: object = {}) => ({
  id, isDone: false, isNotApplicable: false, images: [], remarks: null,
  userId: { id: `u-${id}`, firstName: id, gender },
  accessories: Object.entries(ticks).map(([name, checked]) => ({ name, checked })),
  ...extra,
});
const check = (id: string, submissions: object[], extra: object = {}) =>
  ({ id, label: `${id} uniform`, itemType: 'AUDIT', isDone: false, isNotApplicable: false, requiredImageCount: 1, submissions, ...extra }) as unknown as ChecklistInstanceItem;
const photo = [{ id: 'p', captureMethod: 'LIVE' }];

describe('checkGroupsOf', () => {
  it('offers each team check as a list, with what is left on it', () => {
    const groups = checkGroupsOf([
      check('Boys', [person('a', 'MALE', { Tie: true }, { isDone: true, images: photo }), person('b', 'MALE', { Tie: true }, { isDone: true })]),
      check('Girls', [person('c', 'FEMALE', { Hair: true }, { isDone: true, images: photo })]),
    ]);
    expect(groups.map((g) => [g.label, g.done, g.photosOwed, g.complete])).toEqual([['Boys uniform', 2, 1, false], ['Girls uniform', 1, 0, true]]);
  });

  it('splits one team check when boys and girls have different lists', () => {
    const groups = checkGroupsOf([check('All', [person('a', 'MALE', { Tie: false }), person('b', 'FEMALE', { Hair: false }), person('c', null, { Badge: false })])]);
    expect(groups.map((g) => [g.label, [...g.personIds]])).toEqual([['Boys', ['a']], ['Girls', ['b']], ['Others', ['c']]]);
  });

  it('asks nothing when there is one list for everyone, or other questions too', () => {
    const same = check('All', [person('a', 'MALE', { Badge: false }), person('b', 'FEMALE', { Badge: false })]);
    const boys = check('Boys', [person('a', 'MALE', { Tie: false })]);
    expect(checkGroupsOf([same])).toEqual([]);
    expect(checkGroupsOf([boys, { ...boys, itemType: 'YES_NO' }])).toEqual([]);
    expect(checkGroupsOf([])).toEqual([]);
  });
});

describe('finishesOnMarks', () => {
  const audit = (extra: object) => ({ scoringMode: 'POINTS', items: [check('Boys', [person('a', 'MALE', { Tie: true, Coat: false }, extra)])] });

  it('sends an audit for approval once someone checked has something missing', () => {
    expect(finishesOnMarks(audit({}))).toBe(true);
    expect(finishesOnMarks(audit({ isDone: true }))).toBe(false);
    expect(finishesOnMarks(audit({ isDone: true, isNotApplicable: true }))).toBe(true);
    expect(finishesOnMarks({ ...audit({}), rejectionCount: 1 })).toBe(false);
    expect(finishesOnMarks({ ...audit({}), scoringMode: 'RULE' })).toBe(false);
  });
});
