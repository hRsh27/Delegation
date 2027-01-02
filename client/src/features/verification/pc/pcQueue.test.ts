import { describe, expect, it } from 'vitest';
import { DAY_MS } from '../verificationModel';
import type { QueueWork } from '../queue/queueWork';
import type { RunWork } from '../review/checklistGroups';
import { boxText, headNotice, isOverDay, runSections, teamBoxes, type HandIn } from './pcQueue';

const NOW = 20 * DAY_MS;
const work = (id: string, over: Record<string, unknown> = {}) =>
  ({ id, kind: 'checklist', teamIds: ['t1'], team: 'Repairs', since: NOW, withHead: false, ...over }) as unknown as QueueWork;
const run = (id: string, dayKey: string, team = 'Repairs', isVeryCritical = false) => work(id, { team, row: { dayKey, instance: { isVeryCritical } } }) as RunWork;

describe('runSections', () => {
  const runs = [run('a', '2026-12-30'), run('b', '2026-12-31', 'Billing'), run('c', '2026-12-31')];

  it('lists the oldest day first, or the newest when asked', () => {
    const sections = runSections(runs, 'day', 'oldest', '2027-01-01');
    expect(sections.map((s) => [s.key, s.runs.map((r) => r.id)])).toEqual([['2026-12-30', ['a']], ['2026-12-31', ['b', 'c']]]);
    expect(sections[1].title).toMatch(/^Yesterday, /);
    expect(runSections(runs, 'day', 'newest', '2027-01-01').map((s) => s.key)).toEqual(['2026-12-31', '2026-12-30']);
  });

  it('puts very critical work on top of its day', () => {
    const [, day] = runSections([...runs, run('shutter', '2026-12-31', 'Security', true)], 'day', 'oldest', '2027-01-01');
    expect(day.runs.map((r) => r.id)).toEqual(['shutter', 'b', 'c']);
  });

  it('lists teams by name', () => {
    expect(runSections(runs, 'team', 'newest', '2027-01-01').map((s) => [s.title, s.runs.length])).toEqual([['Billing', 1], ['Repairs', 2]]);
  });
});

describe('teamBoxes', () => {
  it('parts tickets from delegations and keeps the longest wait', () => {
    const [security, ...rest] = teamBoxes([
      work('a', { kind: 'ticket', team: 'Security', teamIds: ['t2'], since: 9 }), work('b', { kind: 'delegation', team: 'Security', teamIds: ['t2'], since: 4 }),
      work('c', { kind: 'ticket', team: 'Transport', teamIds: ['t3'] }),
    ] as HandIn[]);
    expect([security.team, security.oldest, boxText(security)]).toEqual(['Security', 4, '1 ticket, 1 delegation']);
    expect(rest.map(boxText)).toEqual(['1 ticket']);
  });
});

describe('headNotice', () => {
  it('counts only the late ones when there are any, and names the longest wait', () => {
    const notice = headNotice([
      work('a', { withHead: true, since: NOW - 10.5 * DAY_MS }), work('b', { withHead: true, since: NOW - 9 * DAY_MS, team: 'Security', teamIds: ['t2'] }), work('c', { withHead: true }), work('mine', { since: 0 }),
    ], NOW);
    expect(notice).toEqual({ teamId: 't1', team: 'Repairs', otherTeams: 1, late: true, title: '2 checklists are late with the team head', waited: 'more than 10 days' });
  });

  it('still says so when nothing is late, and stays quiet with nothing there', () => {
    expect(headNotice([work('a', { withHead: true, kind: 'ticket' })], NOW)).toMatchObject({ late: false, title: '1 ticket is waiting with the team head', waited: 'less than a day' });
    expect(headNotice([work('mine')], NOW)).toBeNull();
  });
});

describe('isOverDay', () => {
  it('starts after 24 hours', () => {
    expect([isOverDay({ since: NOW - DAY_MS }, NOW), isOverDay({ since: NOW - DAY_MS - 1 }, NOW)]).toEqual([false, true]);
  });
});
