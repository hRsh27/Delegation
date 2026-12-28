import { describe, expect, it } from 'vitest';
import type { ChecklistInstanceItem, ChecklistInstanceItemSubmission } from '../../api/checklistInstances';
import { answerBefore, answerChangeLabel, personChangeLabel, quoted, ticksChangeLabel } from './answerHistory';

const item = (x: Partial<ChecklistInstanceItem>) =>
  ({ id: 'q1', label: 'Is the floor clean?', itemType: 'YES_NO', isDone: false, isNotApplicable: false, booleanAnswer: null, remarks: null, ...x }) as ChecklistInstanceItem;

const person = {
  id: 's1', itemId: 'q1', userId: { firstName: 'Asha', lastName: 'Sharma' },
  accessories: [{ name: 'Name badge', checked: false }, { name: 'Shoes', checked: false }],
} as unknown as ChecklistInstanceItemSubmission;

describe('answerBefore', () => {
  it('clears a first answer and takes its reason away', () => {
    expect(answerBefore(item({}), { itemId: 'q1', isDone: true, notApplicable: true, remarks: 'Closed' })).toEqual({ itemId: 'q1', isDone: false, remarks: null });
  });

  it('puts back an earlier answer with its values', () => {
    const before = item({ isDone: true, booleanAnswer: 'NO', conditionalReasonValue: 'Wet', remarks: 'Told them' });
    expect(answerBefore(before, { itemId: 'q1', isDone: true, booleanAnswer: 'YES' })).toMatchObject({ isDone: true, booleanAnswer: 'NO', conditionalReasonValue: 'Wet', remarks: 'Told them' });
  });

  it('puts back not applicable with its reason, not the answer under it', () => {
    const before = item({ isDone: true, isNotApplicable: true, booleanAnswer: 'YES', remarks: 'Closed' });
    expect(answerBefore(before, { itemId: 'q1', isDone: true, booleanAnswer: 'NO' })).toEqual({ itemId: 'q1', isDone: true, notApplicable: true, remarks: 'Closed' });
  });

  it('only touches the remark when only the remark changed', () => {
    const before = item({ isDone: true, booleanAnswer: 'YES', remarks: 'Old' });
    expect(answerBefore(before, { itemId: 'q1', isDone: true, remarks: 'New' })).toEqual({ itemId: 'q1', isDone: true, remarks: 'Old' });
  });
});

describe('labels', () => {
  it('names the answer and the question', () => {
    expect(answerChangeLabel(item({}), { itemId: 'q1', isDone: true, booleanAnswer: 'YES' })).toBe('Yes on “Is the floor clean?”');
    expect(answerChangeLabel(item({ itemType: 'PASS_FAIL' }), { itemId: 'q1', isDone: true, booleanAnswer: 'NO' })).toBe('Fail on “Is the floor clean?”');
    expect(answerChangeLabel(item({}), { itemId: 'q1', isDone: true, notApplicable: true })).toBe('N/A on “Is the floor clean?”');
    expect(answerChangeLabel(item({}), { itemId: 'q1', isDone: false, remarks: 'x' })).toBe('Remark on “Is the floor clean?”');
    expect(quoted('a'.repeat(80))).toHaveLength(50);
  });

  it('names the person on a team check', () => {
    expect(ticksChangeLabel(person, [{ name: 'Name badge', checked: true }, { name: 'Shoes', checked: false }])).toBe('Name badge ticked, Asha Sharma');
    expect(ticksChangeLabel(person, [{ name: 'Name badge', checked: true }, { name: 'Shoes', checked: true }])).toBe('2 items ticked, Asha Sharma');
    expect(personChangeLabel(person, { isDone: true })).toBe('Check of Asha Sharma');
  });
});
