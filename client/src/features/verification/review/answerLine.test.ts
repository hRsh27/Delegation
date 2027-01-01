import { describe, expect, it } from 'vitest';
import type { ChecklistInstanceItem } from '../../../api/checklistInstances';
import { answerLine } from './answerLine';

const item = (over: Partial<ChecklistInstanceItem> = {}) => ({
  id: 'q', label: 'Is the exit clear?', order: 0, itemType: 'YES_NO', isDone: true, isNotApplicable: false, booleanAnswer: 'YES', acceptableAnswers: ['YES'],
  yesActions: [], noActions: [], requiredImageCount: 0, sendBackCount: 0, images: [], submissions: [], completedByName: 'Arjun Mehta', ...over,
}) as unknown as ChecklistInstanceItem;

describe('answerLine', () => {
  it('shows a good answer as it is', () => {
    expect(answerLine(item())).toMatchObject({ problem: false, text: 'Yes', note: null });
  });

  it('says what a wrong answer should have been', () => {
    expect(answerLine(item({ booleanAnswer: 'NO' }))).toMatchObject({ problem: true, text: 'No. Answer should be Yes.' });
  });

  it('names a missing photo without repeating the good answer', () => {
    expect(answerLine(item({ requiredImageCount: 1 }))).toMatchObject({ problem: true, text: 'Photo is missing.' });
  });

  it('keeps the note with the name of who wrote it', () => {
    expect(answerLine(item({ remarks: 'Two boxes moved.' }))).toMatchObject({ note: 'Two boxes moved.', noteFrom: 'Arjun' });
  });
});
