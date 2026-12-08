import { describe, expect, it } from 'vitest';
import type { CreateImportGroupPreview } from '../../../../api/checklistCreateImport';
import {
  DEFAULT_SCHEDULE, countProofChanges, groupProblem, proofSwap, setProof, removeItem, setAnswer, setOptions, timeWindowLabel, toEditable, toPublishPayload, toggleIds,
} from './createImportModel';

const preview = (over: Partial<CreateImportGroupPreview> = {}): CreateImportGroupPreview => ({
  key: 'opening::DAILY',
  checklistName: 'Opening',
  recurrence: 'DAILY',
  rowIndexes: [1, 2],
  items: [
    { label: 'Floor clean', answer: 'PASS_FAIL', options: [], conflict: false },
    { label: 'Tray state', answer: 'DROPDOWN', options: ['Good', 'Bad'], conflict: true },
  ],
  personIds: ['u1'],
  unmatchedPeople: [],
  storeIds: ['s1'],
  unmatchedStores: [],
  opensTime: '09:00',
  cutoffTime: '11:00',
  lateUntilTime: null,
  timeConflict: false,
  timeProblems: [],
  ...over,
});

describe('bulk create import model', () => {
  it('turns a preview into an editable group with options as text', () => {
    const g = toEditable(preview());
    expect(g.items.map((i) => [i.id, i.optionsText])).toEqual([['opening::DAILY#0', ''], ['opening::DAILY#1', 'Good | Bad']]);
  });

  it('drops a recurrence the popup cannot schedule', () => {
    expect(toEditable(preview({ recurrence: 'TWICE_WEEKLY' })).recurrence).toBe('');
  });

  it('names the first problem in a fixed order', () => {
    const g = toEditable(preview());
    expect(groupProblem(g)).toBeNull();
    expect(groupProblem({ ...g, name: ' ' })).toBe('Needs a checklist name');
    expect(groupProblem(setOptions([g], g.key, g.items[1]!.id, 'Good')[0]!)).toBe('"Tray state" needs at least two options');
    expect(groupProblem({ ...g, storeIds: [] })).toBe('Pick at least one store');
  });

  it('sets the type for all, one checklist or picked questions and clears conflicts', () => {
    const a = toEditable(preview());
    const b = toEditable(preview({ key: 'closing::DAILY' }));
    const all = setAnswer([a, b], 'YES_NO', {});
    expect(all.flatMap((g) => g.items.map((i) => i.answer))).toEqual(['YES_NO', 'YES_NO', 'YES_NO', 'YES_NO']);
    expect(all[0]!.items[1]!.conflict).toBe(false);
    const one = setAnswer([a, b], 'TEXT', { groupKey: b.key });
    expect(one.map((g) => g.items[0]!.answer)).toEqual(['PASS_FAIL', 'TEXT']);
    const picked = setAnswer([a], 'NUMBER', { itemIds: new Set([a.items[1]!.id]) });
    expect(picked[0]!.items.map((i) => i.answer)).toEqual(['PASS_FAIL', 'NUMBER']);
  });

  it('adds or removes photo + remark on Y/N and Pass/Fail only, keeping the type', () => {
    expect(proofSwap('YES_NO', true)).toBe('YES_PHOTO_NO_REMARKS');
    expect(proofSwap('PASS_PHOTO_FAIL_REMARKS', false)).toBe('PASS_FAIL');
    expect(proofSwap('PASS_FAIL', false)).toBeNull();
    expect(proofSwap('NUMBER', true)).toBeNull();
    const g = toEditable(preview());
    expect(countProofChanges([g], true, {})).toBe(1);
    const on = setProof([g], true, {});
    expect(on[0]!.items.map((i) => i.answer)).toEqual(['PASS_PHOTO_FAIL_REMARKS', 'DROPDOWN']);
    expect(setProof(on, false, { itemIds: new Set([g.items[0]!.id]) })[0]!.items[0]!.answer).toBe('PASS_FAIL');
    expect(countProofChanges(on, true, {})).toBe(0);
  });

  it('removes a question and toggles selection', () => {
    const g = toEditable(preview());
    expect(removeItem([g], g.key, g.items[0]!.id)[0]!.items.map((i) => i.label)).toEqual(['Tray state']);
    const on = toggleIds(new Set(), ['a', 'b'], true);
    expect([...toggleIds(on, ['a'], false)]).toEqual(['b']);
  });

  it('labels the time window', () => {
    expect(timeWindowLabel({ opensTime: '09:00', cutoffTime: '13:30', lateUntilTime: '' })).toBe('9:00 AM – 1:30 PM');
    expect(timeWindowLabel({ opensTime: '', cutoffTime: '', lateUntilTime: '' })).toBe('Default times');
  });

  it('builds the publish payload with options only on choice questions', () => {
    const payload = toPublishPayload([toEditable(preview())], { ...DEFAULT_SCHEDULE, responseMode: 'PER_USER' });
    expect(payload.groups[0]!.items).toEqual([
      { label: 'Floor clean', answer: 'PASS_FAIL', options: undefined },
      { label: 'Tray state', answer: 'DROPDOWN', options: ['Good', 'Bad'] },
    ]);
    expect(payload.responseMode).toBe('PER_USER');
    expect(payload.startDate).toBeUndefined();
  });
});
