import { describe, expect, it } from 'vitest';
import type { ChecklistAlarm } from '../../../api/checklistInstances';
import { alarmFace, byAlarmUrgency, snoozeOptions, timeLeft } from './alarmStatus';

const MIN = 60_000;
const NOW = Date.parse('2026-12-11T10:00:00Z');

const alarm = (over: Partial<ChecklistAlarm>): ChecklistAlarm => ({
  instanceId: 'a',
  title: 'Accounts Head - GST & TDS',
  kind: 'DUE',
  deadlineAt: new Date(NOW + 60 * MIN).toISOString(),
  closesAt: new Date(NOW + 60 * MIN).toISOString(),
  late: false,
  staysOpen: false,
  asHead: false,
  openItems: 2,
  openQuestions: ['GSTR-1 filed', 'TDS paid'],
  snoozeChoices: [],
  snoozedUntil: null,
  rungAt: null,
  ...over,
});

describe('timeLeft', () => {
  it('rounds down and never shows less than a minute', () => {
    expect(timeLeft(10 * 1000)).toBe('1 min');
    expect(timeLeft(59 * MIN + 59_000)).toBe('59 min');
    expect(timeLeft(60 * MIN)).toBe('1 hour');
    expect(timeLeft(47 * 60 * MIN)).toBe('47 hours');
    expect(timeLeft(3 * 24 * 60 * MIN + 5 * MIN)).toBe('3 days');
  });
});

const at = (ms: number) => new Date(NOW + ms).toISOString();
const DAY = 24 * 60 * MIN;

describe('alarmFace', () => {
  it('names no closing day for a checklist that stays open', () => {
    const open = { staysOpen: true, closesAt: '2999-12-31T00:00:00.000Z' };
    expect(alarmFace(alarm({ ...open, late: true }), NOW)).toMatchObject({ tone: 'late', figure: 'Late', line: 'It stays open until you submit it.' });
    expect(alarmFace(alarm(open), NOW)).toMatchObject({ tone: 'due', figure: 'Due', unit: 'today' });
  });

  it('counts down a run about to close, and empties the ring over the last half hour', () => {
    expect(alarmFace(alarm({ kind: 'CLOSING', deadlineAt: at(15 * MIN) }), NOW)).toMatchObject({ tone: 'soon', figure: '15', unit: 'min left', share: 0.5, brief: 'Closes in 15 min' });
  });

  it('says how long a late run can still be finished', () => {
    const face = alarmFace(alarm({ late: true, closesAt: at(2 * DAY) }), NOW);
    expect(face).toMatchObject({ tone: 'late', figure: '2', unit: 'days left', brief: 'Late, 2 days left' });
    expect(face.line).toContain('Fill it by');
  });

  it('tells a head their team missed a critical one and how long they have', () => {
    const face = alarmFace(alarm({ late: true, asHead: true, closesAt: at(4 * DAY) }), NOW);
    expect(face).toMatchObject({ tone: 'late', figure: '4', unit: 'days left' });
    expect(face.line).toContain('critical');
  });
});

describe('byAlarmUrgency', () => {
  it('puts one about to close first, then late ones, then ones due today', () => {
    const list = [alarm({ instanceId: 'due' }), alarm({ instanceId: 'late', late: true }), alarm({ instanceId: 'soon', kind: 'CLOSING' })];
    expect(list.sort(byAlarmUrgency(NOW)).map((a) => a.instanceId)).toEqual(['soon', 'late', 'due']);
  });
});

describe('snoozeOptions', () => {
  it('leaves out a snooze that would ring after it closes', () => {
    const closing = alarm({ kind: 'CLOSING', deadlineAt: at(18 * MIN), closesAt: at(18 * MIN), snoozeChoices: ['10m', '30m'] });
    expect(snoozeOptions(closing, NOW).map((o) => o.choice)).toEqual(['10m']);
  });

  it('offers tomorrow only while the checklist is still open then', () => {
    const choices = { snoozeChoices: ['30m', '2h', 'tomorrow'] as const, tomorrowAt: at(20 * 60 * MIN) };
    const due = (closesAt: string) => alarm({ snoozeChoices: [...choices.snoozeChoices], tomorrowAt: choices.tomorrowAt, closesAt });
    expect(snoozeOptions(due(at(3 * DAY)), NOW).map((o) => o.choice)).toEqual(['30m', '2h', 'tomorrow']);
    expect(snoozeOptions(due(at(10 * 60 * MIN)), NOW).map((o) => o.choice)).toEqual(['30m', '2h']);
  });

  it('still offers tomorrow when an older server does not say when that is', () => {
    expect(snoozeOptions(alarm({ snoozeChoices: ['tomorrow'] }), NOW)).toEqual([{ choice: 'tomorrow', label: 'Tomorrow', when: undefined }]);
  });
});
