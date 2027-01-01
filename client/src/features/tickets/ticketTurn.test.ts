import { describe, expect, it } from 'vitest';
import type { Ticket } from '../../api/ticket';
import { groupTicketsByTurn, groupTicketsToClaim, ticketTurnOf } from './ticketTurn';

const worker = { id: 'w', role: 'AGENT' as const, departmentId: 'd' };
const head = { id: 'h', role: 'MANAGER' as const, departmentId: 'd' };
const pc = { id: 'p', role: 'PC' as const, departmentId: null };
const ticket = (over: Partial<Ticket> = {}) =>
  ({ id: 't', userId: 'x', assigneeId: 'w', departmentId: 'd', status: 'OPEN', claimedAt: '2026-01-01', reviewers: [], ...over }) as Ticket;
const toClaim = { claimOpenedAt: '2026-01-01', claimedAt: null };

describe('whose turn a ticket is', () => {
  it('gives the person doing the work their next step', () => {
    expect(ticketTurnOf(ticket(), worker, [worker])).toBe('start');
    expect(ticketTurnOf(ticket({ status: 'IN_PROGRESS' }), worker, [worker])).toBe('finish');
    expect(ticketTurnOf(ticket({ status: 'ON_HOLD' }), worker, [worker])).toBe('resume');
    expect(ticketTurnOf(ticket({ status: 'IN_PROGRESS' }), head, [head])).toBeNull();
  });

  it('offers a claim to the team, or only to the person it was given to', () => {
    expect(ticketTurnOf(ticket({ ...toClaim, assigneeId: null }), worker, [worker])).toBe('claim');
    expect(ticketTurnOf(ticket(toClaim), worker, [worker])).toBe('claim');
    expect(ticketTurnOf(ticket({ ...toClaim, assigneeId: 'z' }), worker, [worker])).toBeNull();
  });

  it('asks the head about a new ticket and the PC about finished work', () => {
    const fresh = ticket({ awaitingHeadApproval: true, assigneeId: null });
    expect(ticketTurnOf(fresh, head, [head])).toBe('review');
    expect(ticketTurnOf(fresh, worker, [worker])).toBeNull();
    const finished = ticket({ status: 'PENDING_APPROVAL', approvalStage: 'PC' });
    expect(ticketTurnOf(finished, pc, [pc])).toBe('review');
    expect(ticketTurnOf(finished, worker, [worker])).toBeNull();
  });

  it('groups without changing the order, and leaves empty groups out', () => {
    const list = [ticket({ id: '1', assigneeId: 'z' }), ticket({ id: '2' }), ticket({ id: '3', declinedAt: '2026-01-02' }), ticket({ id: '4', status: 'CLOSED' })];
    const ids = groupTicketsByTurn(list, worker, [worker]).map((g) => [g.title, ...g.rows.map((r) => r.ticket.id)]);
    expect(ids).toEqual([['Your turn', '2'], ['With others', '1'], ['Done', '3', '4']]);
    expect(groupTicketsByTurn([], worker, [worker])).toEqual([]);
  });

  it('puts what was given to me above what is open to the team', () => {
    const groups = groupTicketsToClaim([ticket({ ...toClaim, id: '1', assigneeId: null }), ticket({ ...toClaim, id: '2' })], worker, [worker]);
    expect(groups.map((g) => [g.title, g.rows[0]?.ticket.id])).toEqual([['Given to you', '2'], ['Open to your team', '1']]);
  });
});
