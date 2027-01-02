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

  it('shows a prescription before the photos, and says that approving accepts it', () => {
    const file = (id: string, mimeType: string) => ({ id, url: `/${id}`, mimeType, originalFilename: id, captureMethod: 'GALLERY' });
    const person = (firstName: string, checked: boolean, proofs: unknown[]) => ({
      id: firstName, userId: { id: firstName, firstName, lastName: null }, accessories: [{ name: 'Shoes', checked }], isDone: true, isNotApplicable: false, images: [file(`${firstName}.jpg`, 'image/jpeg')], proofs,
    });
    const submissions = [person('Sita', false, [file('slip.pdf', 'application/pdf')]), person('Ravi', true, [])];
    const line = answerLine(item({ itemType: 'AUDIT', booleanAnswer: null, acceptableAnswers: null, submissions } as unknown as Partial<ChecklistInstanceItem>));
    expect(line.text).toContain('Proof attached for Sita. Approving accepts it.');
    expect(line.photos.map((photo) => photo.name)).toEqual(['Proof for Sita', 'Sita.jpg', 'Ravi.jpg']);
  });
});
