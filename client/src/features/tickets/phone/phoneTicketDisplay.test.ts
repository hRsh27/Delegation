import { describe, expect, it } from 'vitest';
import type { Ticket } from '../../../api/ticket';
import { openChecklistItems, phoneTicketLine, ticketDueText, ticketRoute } from './phoneTicketDisplay';

const now = new Date(2026, 11, 31, 10).getTime();
const hoursFromNow = (hours: number) => new Date(now + hours * 3_600_000).toISOString();
const ticket = (over: Partial<Ticket> = {}) =>
  ({ id: 't', userId: 'x', assigneeId: 'w', status: 'IN_PROGRESS', claimedAt: hoursFromNow(-5), createdAt: hoursFromNow(-25), tatHours: 8, ...over }) as Ticket;
const line = (over: Partial<Ticket>, needsMyDecision = false) =>
  phoneTicketLine(ticket(over), { now, userId: 'w', nameOf: (id) => (id === 'x' ? 'Sunita Kaur' : id === 'w' ? 'Karan Rao' : undefined), needsMyDecision });

describe('a ticket on a phone', () => {
  it('says how late it is, or the day it is due', () => {
    expect(ticketDueText({ tatDueAt: hoursFromNow(-16) }, now)).toEqual({ text: '16 hours late', late: true });
    expect(ticketDueText({ tatDueAt: hoursFromNow(5) }, now)).toEqual({ text: 'Due today', late: false });
    expect(ticketDueText({ tatDueAt: hoursFromNow(24) }, now)).toEqual({ text: 'Due tomorrow', late: false });
    expect(ticketDueText({ tatDueAt: null }, now)).toEqual({ text: 'No due time', late: false });
  });

  it('names who has it and what it waits for', () => {
    expect(line({ tatDueAt: hoursFromNow(-2) })).toMatchObject({ who: 'You', when: '2 hours late', late: true });
    expect(line({ awaitingHeadApproval: true }, true)).toMatchObject({ who: 'From Sunita Kaur', when: 'Waiting 1 day' });
    expect(line({ status: 'OPEN', assigneeId: null, claimOpenedAt: hoursFromNow(-1), claimedAt: null })).toMatchObject({ who: 'Open to claim', when: '8 hours to finish' });
  });

  it('says who acts on a new ticket first', () => {
    expect(ticketRoute({ team: 'Housekeeping', headFirst: true, taker: 'Karan' })).toEqual({ first: 'The Housekeeping head checks it first.', then: 'Then Karan gets it.' });
    expect(ticketRoute({ team: 'Housekeeping', headFirst: true, taker: null }).then).toBe('Then anyone in the team can claim it.');
    expect(ticketRoute({ team: 'Housekeeping', headFirst: false, taker: 'Karan' })).toEqual({ first: 'Karan gets it.' });
    expect(ticketRoute({ team: 'Housekeeping', headFirst: false, taker: null })).toEqual({ first: 'Anyone in Housekeeping can claim it.' });
  });

  it('counts a checklist item as open until it is ticked or has a remark', () => {
    const items = [{ isDone: true }, { isDone: false, remarks: 'No paper' }, { isDone: false, remarks: ' ' }];
    expect(openChecklistItems({ checklists: [{ items }] } as unknown as Ticket)).toHaveLength(1);
  });
});
