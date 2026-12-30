import { describe, expect, it } from 'vitest';
import type { ChecklistInstance } from '../../api/checklistInstances';
import { filledByText, standInLabel, standInOf } from './standIn';

const PEOPLE: Record<string, string> = { asha: 'Asha', anil: 'Anil Admin' };
const run = (answeredBy: (string | null)[], extra: Partial<ChecklistInstance> = {}) => ({
  assigneeIds: ['asha'], submittedAt: '2026-12-30T10:00:00.000Z', submittedByName: 'Asha',
  items: answeredBy.map((id) => ({ isDone: id !== null, completedBy: id, completedByName: id && PEOPLE[id], waiveReason: id === 'anil' ? 'Device not working' : null })),
  ...extra,
}) as unknown as ChecklistInstance;

describe('standInOf', () => {
  it('names who filled it for the person, with the reason', () => {
    const standIn = standInOf(run(['anil', 'anil']))!;
    expect(standIn).toEqual({ names: 'Anil Admin', all: true, reason: 'Device not working' });
    expect(standInLabel(standIn)).toBe('Done by Anil Admin');
    expect(filledByText(run(['anil', 'anil']), ['Asha'])).toBe('Anil Admin for Asha');
  });

  it('says when only some of the answers are theirs', () => {
    expect(standInLabel(standInOf(run(['asha', 'anil']))!)).toBe('Partly done by Anil Admin');
    expect(filledByText(run(['asha', 'anil']), ['Asha'])).toBe('Asha, partly Anil Admin');
  });

  it('is nothing when the person filled it, it is not sent yet, or it was given to nobody', () => {
    expect(standInOf(run(['asha', 'asha']))).toBeNull();
    expect(filledByText(run(['asha']), ['Asha'])).toBe('Asha');
    expect(standInOf(run(['anil', null], { submittedAt: null }))).toBeNull();
    expect(standInOf(run(['anil'], { assigneeIds: [] }))).toBeNull();
  });
});
