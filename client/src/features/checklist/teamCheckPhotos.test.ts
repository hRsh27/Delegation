import { describe, expect, it } from 'vitest';
import { owesPhoto, personPhotos } from './teamCheckPhotos';
import type { ChecklistInstanceItemSubmission } from '../../api/checklistInstances';

type Person = Pick<ChecklistInstanceItemSubmission, 'isDone' | 'isNotApplicable' | 'images' | 'accessories'>;

const rule = { requiredImageCount: 0, requiresLivePhoto: false, auditPhotoOnlyOnMiss: false };
const shot = (captureMethod: 'LIVE' | 'GALLERY') => ({ captureMethod }) as Person['images'][number];
const person = (over: Partial<Person> = {}): Person => ({ isDone: true, isNotApplicable: false, images: [], accessories: [{ name: 'Badge', checked: true }], ...over });

describe('team check photos', () => {
  it('owes one photo after the check, until it is added', () => {
    expect(owesPhoto(rule, person())).toBe(true);
    expect(owesPhoto(rule, person({ images: [shot('GALLERY')] }))).toBe(false);
  });

  it('owes nothing before the check, or for a skipped person', () => {
    expect(owesPhoto(rule, person({ isDone: false }))).toBe(false);
    expect(owesPhoto(rule, person({ isNotApplicable: true }))).toBe(false);
  });

  it('asks only when something is missing, when the question says so', () => {
    const onlyOnMiss = { ...rule, auditPhotoOnlyOnMiss: true };
    expect(owesPhoto(onlyOnMiss, person())).toBe(false);
    expect(owesPhoto(onlyOnMiss, person({ accessories: [{ name: 'Badge', checked: false }] }))).toBe(true);
  });

  it('counts only live photos when the question asks for live, up to the number asked', () => {
    const live = { ...rule, requiredImageCount: 2, requiresLivePhoto: true };
    expect(personPhotos(live, person({ images: [shot('LIVE'), shot('GALLERY')] }))).toMatchObject({ required: 2, have: 1, left: 1 });
  });
});
