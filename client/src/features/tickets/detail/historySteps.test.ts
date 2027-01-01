import { describe, expect, it } from 'vitest';
import { historySteps } from './historySteps';
import type { Ticket } from '../../../api/ticket';

const move = (id: string, fromStatus: string, toStatus: string, hour: number) =>
  ({ id, fromStatus, toStatus, createdAt: new Date(Date.UTC(2026, 10, 17, hour)).toISOString(), remark: '', changedByUser: { firstName: 'Ravi' }, photos: [] });

const ticket = {
  createdAt: new Date(Date.UTC(2026, 10, 17, 8)).toISOString(), status: 'IN_PROGRESS', raisedBy: { firstName: 'Asha' },
  statusUpdates: [
    move('1', 'OPEN', 'IN_PROGRESS', 9), move('2', 'IN_PROGRESS', 'ON_HOLD', 10), move('3', 'ON_HOLD', 'IN_PROGRESS', 11),
    move('4', 'IN_PROGRESS', 'PENDING_APPROVAL', 12), move('5', 'PENDING_APPROVAL', 'IN_PROGRESS', 13),
  ],
} as unknown as Ticket;

describe('historySteps', () => {
  it('names each step in plain words, newest first', () => {
    expect(historySteps(ticket).map((s) => s.label)).toEqual(['Sent back to work', 'Marked completed', 'Work resumed', 'Put on hold', 'Work started', 'Raised']);
  });

  it('adds the claim between the head and the work when asked', () => {
    const claimed = { ...ticket, claimedAt: new Date(Date.UTC(2026, 10, 17, 8, 30)).toISOString(), assigneeId: 'u1', assignee: { firstName: 'Ravi' } } as unknown as Ticket;
    expect(historySteps(claimed, undefined, true).at(-2)).toMatchObject({ label: 'Claimed', whoId: 'u1' });
    expect(historySteps(claimed).some((s) => s.label === 'Claimed')).toBe(false);
  });

  it('puts the wait for the head on top', () => {
    const [first] = historySteps({ ...ticket, awaitingHeadApproval: true, statusUpdates: [] } as Ticket, 'IT');
    expect(first).toMatchObject({ label: 'Waiting for head approval', whoNote: 'IT head will decide', pending: true });
  });
});
