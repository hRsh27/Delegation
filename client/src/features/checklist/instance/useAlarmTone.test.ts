import { describe, expect, it } from 'vitest';
import type { ChecklistAlarm } from '../../../api/checklistInstances';
import { alarmsDue } from './useAlarmTone';

const alarm = (instanceId: string, kind: ChecklistAlarm['kind']): ChecklistAlarm => ({
  instanceId,
  title: instanceId,
  kind,
  deadlineAt: '2026-12-11T10:00:00Z',
  closesAt: '2026-12-11T12:00:00Z',
  late: false,
  openItems: 2,
  openQuestions: ['Cash counted', 'Safe locked'],
  snoozeChoices: [],
  snoozedUntil: null,
});

const MIN = 60_000;

describe('alarmsDue', () => {
  const closing = alarm('a', 'CLOSING');
  const due = alarm('b', 'DUE');

  it('rings an alarm the first time it shows', () => {
    expect(alarmsDue([closing, due], new Map(), 0)).toEqual([closing, due]);
  });

  it('rings a closing run again after 10 minutes and a due one after 30', () => {
    const rang = new Map([['a', 0], ['b', 0]]);
    expect(alarmsDue([closing, due], rang, 9 * MIN)).toEqual([]);
    expect(alarmsDue([closing, due], rang, 10 * MIN)).toEqual([closing]);
    expect(alarmsDue([closing, due], rang, 30 * MIN)).toEqual([closing, due]);
  });
});
