import { describe, expect, it } from 'vitest';
import type { Ticket, TicketStatus, TicketStatusUpdate } from '../../../api/ticket';
import { ticketHandInOf, ticketHoldOf, ticketMoves, ticketWaitingLine } from './ticketStatusModel';

const HOUR = 3_600_000;
const now = Date.parse('2026-12-29T10:00:00.000Z');
const ago = (hours: number) => new Date(now - hours * HOUR).toISOString();

const update = (id: string, fromStatus: TicketStatus, toStatus: TicketStatusUpdate['toStatus'], hours: number, remark = ''): TicketStatusUpdate =>
  ({ id, ticketId: 't', fromStatus, toStatus, remark, changedBy: 'u1', changedByUser: null, photos: [], createdAt: ago(hours) });

const ticket = (over: Partial<Ticket> = {}) => ({
  status: 'IN_PROGRESS',
  assigneeId: 'u1',
  assignee: { id: 'u1', email: '', firstName: 'Asha', role: 'USER' },
  tatHours: 24,
  tatDueAt: new Date(now + 5 * HOUR).toISOString(),
  statusUpdates: [],
  claimOpenedAt: null,
  claimedAt: null,
  awaitingHeadApproval: false,
  declinedAt: null,
  ...over,
}) as unknown as Ticket;

const line = (t: Ticket, over: Partial<Parameters<typeof ticketWaitingLine>[1]> = {}) => ticketWaitingLine(t, { now, claimIsMine: false, ...over });

describe('ticketMoves', () => {
  it('offers the next step first and keeps "Open" for the admin and PC', () => {
    expect(ticketMoves('IN_PROGRESS', false)).toEqual({ next: { to: 'PENDING_APPROVAL', label: 'Mark completed' }, others: [{ to: 'ON_HOLD', label: 'Put on hold' }] });
    expect(ticketMoves('IN_PROGRESS', true).others.map((m) => m.to)).toEqual(['ON_HOLD', 'OPEN']);
  });

  it('only lets a closed ticket be reopened', () => {
    expect(ticketMoves('CLOSED', true)).toEqual({ next: null, others: [{ to: 'IN_PROGRESS', label: 'Reopen' }] });
  });

  it('never offers the status the ticket is already in, or closing it without approval', () => {
    for (const status of ['OPEN', 'IN_PROGRESS', 'ON_HOLD', 'PENDING_APPROVAL', 'CLOSED'] as const) {
      const { next, others } = ticketMoves(status, true);
      const targets = [next, ...others].flatMap((m) => (m ? [m.to] : []));
      expect(targets).not.toContain(status);
      expect(targets).not.toContain('CLOSED');
      expect(new Set(targets).size).toBe(targets.length);
    }
  });
});

describe('ticketHandInOf', () => {
  const updates = [update('new', 'IN_PROGRESS', 'PENDING_APPROVAL', 1, 'Fixed'), update('old', 'IN_PROGRESS', 'PENDING_APPROVAL', 9)];

  it('is the latest hand-in while it stands', () => {
    expect(ticketHandInOf(ticket({ status: 'PENDING_APPROVAL', statusUpdates: updates }))?.id).toBe('new');
  });

  it('is nothing once the work was sent back', () => {
    expect(ticketHandInOf(ticket({ status: 'IN_PROGRESS', statusUpdates: updates }))).toBeNull();
  });
});

describe('ticketWaitingLine', () => {
  it('names who is working, and says "you" to that person', () => {
    expect(line(ticket())).toEqual({ who: 'Asha is working on it', late: null });
    expect(line(ticket(), { viewerId: 'u1' }).who).toBe('You are working on it');
  });

  it('says how late it is once the due time has passed', () => {
    expect(line(ticket({ tatDueAt: ago(50) })).late).toBe('Late by 2 days');
  });

  it('says how long it has been on hold, and gives the reason', () => {
    const held = ticket({ status: 'ON_HOLD', statusUpdates: [update('h', 'IN_PROGRESS', 'ON_HOLD', 5, 'Waiting for parts')] });
    expect(line(held).who).toBe('On hold for 5 hours');
    expect(ticketHoldOf(held)?.remark).toBe('Waiting for parts');
    expect(ticketHoldOf({ ...held, status: 'IN_PROGRESS' })).toBeNull();
  });

  it('tells the person it was given to that the clock starts at the claim', () => {
    const given = ticket({ status: 'OPEN', claimOpenedAt: ago(1), headClaimer: { id: 'h', email: '', firstName: 'Meena', role: 'MANAGER' } });
    expect(line(given, { claimIsMine: true }).who).toBe('Meena gave this to you. 1 day to finish, counted from the claim.');
    expect(line(given).who).toBe('Waiting for Asha to claim it. 1 day to finish, counted from the claim.');
  });

  it('says when nobody has it', () => {
    expect(line(ticket({ status: 'OPEN', assigneeId: null, assignee: null })).who).toBe('Waiting for someone to be assigned');
  });
});
