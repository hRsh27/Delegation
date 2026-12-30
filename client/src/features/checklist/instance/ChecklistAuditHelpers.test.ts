import { describe, expect, it } from 'vitest';
import { peopleLeftText, statusDetail, type AuditPerson, type AuditStatus } from './ChecklistAuditHelpers';

const person = (status: AuditStatus, over: Partial<AuditPerson> = {}): AuditPerson => ({
  id: status, name: 'Person One', isMe: false, store: null, occupation: null, status, dressType: null,
  score: null, missedCritical: false, ticked: 0, total: 8, ...over,
});

describe('statusDetail', () => {
  it('counts what is ticked and what is missing', () => {
    expect(statusDetail(person('progress', { ticked: 3 }))).toBe('3 of 8 ticked');
    expect(statusDetail(person('flagged', { ticked: 7 }))).toBe('1 missing');
    expect(statusDetail(person('flagged', { ticked: 6, missedCritical: true }))).toBe('2 missing, critical item');
  });

  it('stays quiet when the icon says it all', () => {
    expect(statusDetail(person('new'))).toBeNull();
    expect(statusDetail(person('done', { ticked: 8 }))).toBeNull();
  });
});

describe('peopleLeftText', () => {
  it('says who is left and which photos are owed', () => {
    expect(peopleLeftText([person('new'), person('progress'), person('done')])).toBe('2 left to check');
    expect(peopleLeftText([person('fix'), person('photo')])).toBe('1 left to check, 1 photo needed');
    expect(peopleLeftText([person('photo'), person('photo'), person('done')])).toBe('2 photos needed');
    expect(peopleLeftText([person('done'), person('flagged'), person('na')])).toBe('Everyone is checked');
  });
});
