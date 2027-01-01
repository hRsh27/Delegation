import { describe, expect, it } from 'vitest';
import { DAY_MS, UNASSIGNED, type ChecklistRow } from '../verificationModel';
import { approveAllAsk, filterWork, groupByTeam, headWaitText, runWork, waitingWithHeads, type QueueWork, type WorkFilters } from './queueWork';

const work = (id: string, over: Partial<Omit<QueueWork, 'kind'>> & { kind?: QueueWork['kind'] } = {}) => ({
  id, kind: 'checklist', title: `Round ${id}`, person: 'Ravi Nair', personIds: ['p1'], teamIds: ['t1'], team: 'Repairs', storeId: 's1',
  since: 0, problems: 0, score: 100, withHead: false, haystack: `round ${id}`, ...over,
}) as QueueWork;

const ALL: WorkFilters = { q: '', team: null, store: null, person: null, problems: false, sort: 'oldest' };
const ids = (list: readonly QueueWork[]) => list.map((w) => w.id);

describe('filterWork', () => {
  const list = [work('a', { since: 3, score: 88, problems: 1 }), work('b', { since: 1, teamIds: ['t2'] }), work('c', { since: 2, kind: 'ticket', score: null, storeId: null })];

  it('sorts by age or by score, with unscored work last', () => {
    expect(ids(filterWork(list, ALL))).toEqual(['b', 'c', 'a']);
    expect(ids(filterWork(list, { ...ALL, sort: 'newest' }))).toEqual(['a', 'c', 'b']);
    expect(ids(filterWork(list, { ...ALL, sort: 'score' }))).toEqual(['a', 'b', 'c']);
  });

  it('keeps only what every filter allows', () => {
    expect(ids(filterWork(list, { ...ALL, team: 't2' }))).toEqual(['b']);
    expect(ids(filterWork(list, { ...ALL, store: 's1', problems: true }))).toEqual(['a']);
    expect(ids(filterWork(list, { ...ALL, q: ' ROUND c ' }))).toEqual(['c']);
  });
});

describe('groupByTeam', () => {
  it('lists teams by name, checklists first in each, and work without a team at the end', () => {
    const groups = groupByTeam([
      work('none', { team: 'No team', teamIds: [UNASSIGNED] }), work('task', { kind: 'delegation', team: 'Security' }), work('run', { team: 'Security' }), work('fix', { team: 'Repairs' }),
    ]);
    expect(groups.map((g) => [g.title, ids(g.work)])).toEqual([['Repairs', ['fix']], ['Security', ['run', 'task']], ['No team', ['none']]]);
  });
});

describe('waitingWithHeads', () => {
  it('counts what each head holds, and how much of it is late', () => {
    const now = 20 * DAY_MS;
    const heads = waitingWithHeads([work('a', { withHead: true }), work('b', { withHead: true, since: now }), work('mine')], now);
    expect(heads).toEqual([{ teamId: 't1', team: 'Repairs', count: 2, late: 1, noun: 'checklist' }]);
    expect(headWaitText(heads[0])).toBe('1 checklist late');
    expect(headWaitText({ ...heads[0], late: 0 })).toBe('2 checklists waiting');
  });

  it('says items when a head holds more than one kind', () => {
    const [head] = waitingWithHeads([work('a', { withHead: true }), work('b', { withHead: true, kind: 'ticket' })], 0);
    expect(head.noun).toBe('item');
  });
});

describe('runWork', () => {
  const row = { id: 'a', assigneeNames: [], deptIds: [], risk: {}, instance: { assigneeIds: [], approvalStage: 'HOD' } } as unknown as ChecklistRow;

  it('keeps what waits for a team head apart for an admin and a PC, and not for the head', () => {
    expect(runWork(row, true).withHead).toBe(true);
    expect(runWork(row, false).withHead).toBe(false);
  });
});

describe('approveAllAsk', () => {
  it('names the one with a problem', () => {
    expect(approveAllAsk([work('a'), work('b', { title: 'Fire exit check', problems: 1 })], 'checklist')).toEqual({
      title: 'Approve all 2 checklists?',
      description: 'Fire exit check from Ravi Nair has 1 problem. You may want to open it first.',
    });
  });

  it('counts them when there are several, and says so when there are none', () => {
    expect(approveAllAsk([work('a', { problems: 1 }), work('b', { problems: 2 })]).description).toMatch(/^2 of them have problems/);
    expect(approveAllAsk([work('a'), work('b')]).title).toBe('Approve all 2?');
  });
});
