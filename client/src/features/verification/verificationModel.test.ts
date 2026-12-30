import { describe, expect, it } from 'vitest';
import { computeRisk } from './verificationModel';
import type { ChecklistInstanceItem } from '../../api/checklistInstances';

const person = (photos: number, hasEverything = true) => ({
  isDone: true,
  isNotApplicable: false,
  accessories: [{ checked: true }, { checked: hasEverything }],
  images: Array.from({ length: photos }, () => ({ captureMethod: 'LIVE' })),
});

const teamCheck = (submissions: ReturnType<typeof person>[], over: Partial<ChecklistInstanceItem> = {}) => ({
  itemType: 'AUDIT',
  isDone: true,
  isNotApplicable: false,
  requiredImageCount: 0,
  sendBackCount: 0,
  acceptableAnswers: [],
  images: [],
  submissions,
  ...over,
}) as unknown as ChecklistInstanceItem;

describe('computeRisk', () => {
  it("counts a team check's photos person by person", () => {
    const risk = computeRisk({ scoringMode: 'POINTS', items: [teamCheck([person(1), person(2), person(0)])] });
    expect(risk).toMatchObject({ photosNeeded: 3, photosHave: 2, photosTaken: 3 });
  });

  it('asks no photo of someone who has everything when photos are only for a miss', () => {
    const risk = computeRisk({ scoringMode: 'POINTS', items: [teamCheck([person(0), person(1, false)], { auditPhotoOnlyOnMiss: true })] });
    expect(risk).toMatchObject({ photosNeeded: 1, photosHave: 1, photosTaken: 1 });
  });
});
