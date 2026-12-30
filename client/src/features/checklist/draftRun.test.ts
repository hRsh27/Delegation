import { describe, expect, it } from 'vitest';
import type { ChecklistInstance, ChecklistInstanceItem } from '../../api/checklistInstances';
import { getInstanceView } from './checklistDisplay';

const NOW = Date.parse('2026-12-23T12:00:00Z');
const item = (id: string, over: Partial<ChecklistInstanceItem> = {}) =>
  ({
    id, label: id, itemType: 'YES_NO', isDone: true, isNotApplicable: false, booleanAnswer: 'YES', acceptableAnswers: ['YES'], sendBackCount: 0,
    requiredImageCount: 1, requiresLivePhoto: false, waivedAt: null, images: [], submissions: [], ...over,
  }) as unknown as ChecklistInstanceItem;
const photo = { id: 'p', purpose: 'GENERAL', captureMethod: 'LIVE' } as unknown as ChecklistInstanceItem['images'][number];
const run = (over: Partial<ChecklistInstance> = {}) =>
  ({
    id: 'run', title: 'Closing round', recurrence: 'DAILY', opensTime: null, cutoffTime: '18:30', verificationStatus: 'NOT_SUBMITTED', scoringMode: 'RULE',
    periodStart: '2026-12-22T00:00:00.000Z', periodEnd: '2026-12-23T00:00:00.000Z', completedFirstAt: null, items: [item('a'), item('b')], ...over,
  }) as unknown as ChecklistInstance;
const today = { periodStart: '2026-12-23T00:00:00.000Z', periodEnd: '2026-12-24T00:00:00.000Z' };
const withPhotos = [item('a', { images: [photo] }), item('b', { images: [photo] })];

describe('a checklist nobody submitted', () => {
  it('is not done while its photos are missing', () => {
    const view = getInstanceView(run({ items: [item('a', { images: [photo] }), item('b')] }), NOW);
    expect(view).toMatchObject({ done: 1, total: 2, progress: 50, compliance: 50, isComplete: true, draft: true, overdue: true, chipStatus: 'overdue' });
  });

  it('scores no marks in an audit before the photo is in', () => {
    expect(getInstanceView(run({ scoringMode: 'POINTS' }), NOW).compliance).toBeNull();
    expect(getInstanceView(run({ scoringMode: 'POINTS', items: withPhotos }), NOW).compliance).toBe(100);
  });

  it('is a draft once the deadline has passed, not before', () => {
    expect(getInstanceView(run({ items: withPhotos }), NOW)).toMatchObject({ draft: true, verification: { label: 'Draft, not submitted' } });
    expect(getInstanceView(run({ ...today, items: withPhotos }), NOW)).toMatchObject({ draft: false, overdue: false, chipStatus: 'due', verification: { label: 'Ready to submit' } });
  });

  it('is completed only when submitted, and late when that came after the deadline', () => {
    const sent = { items: withPhotos, verificationStatus: 'PENDING_APPROVAL' as const };
    expect(getInstanceView(run({ ...sent, completedFirstAt: '2026-12-22T12:00:00.000Z' }), NOW)).toMatchObject({ chipStatus: 'completed', draft: false, overdue: false, doneLate: false });
    expect(getInstanceView(run({ ...sent, completedFirstAt: '2026-12-23T11:00:00.000Z' }), NOW)).toMatchObject({ chipStatus: 'completed', doneLate: true });
  });
});
