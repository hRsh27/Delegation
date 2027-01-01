import { clockText, dayText } from '../../../lib/dayText';
import { runNoun } from '../pointsScore';
import { describeInstanceEnd } from '../checklistDisplay';
import type { AlarmSnoozeChoice, ChecklistAlarm } from '../../../api/checklistInstances';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** Closing soon, late, or due today. Each has its own colour. */
export type AlarmTone = 'soon' | 'late' | 'due';

export const ALARM_FILL: Record<AlarmTone, string> = {
  soon: 'bg-alarm-soon',
  late: 'bg-alarm-late',
  due: 'bg-alarm-due',
};

/** Dark words in the alarm's own colour, for a white button on its fill. */
export const ALARM_INK: Record<AlarmTone, string> = {
  soon: 'text-alarm-soon',
  late: 'text-alarm-late',
  due: 'text-alarm-due',
};

export interface AlarmFace {
  tone: AlarmTone;
  /** The big word or number in the ring, and the small words under it. */
  figure: string;
  unit: string;
  /** How much of the ring is filled, 0 to 1. */
  share: number;
  /** The sentence under the checklist's name. */
  line: string;
  /** The same in a few words, for a list. */
  brief: string;
}

const plural = (n: number, one: string) => (n === 1 ? one : `${one}s`);

/** How long is left, rounded down so it never promises more time than there is. */
const spanOf = (ms: number): { count: number; word: string } => {
  if (ms < HOUR) return { count: Math.max(1, Math.floor(ms / MIN)), word: 'min' };
  const unit = ms < 2 * DAY ? { ms: HOUR, one: 'hour' } : { ms: DAY, one: 'day' };
  const count = Math.floor(ms / unit.ms);
  return { count, word: plural(count, unit.one) };
};

/** "12 min", "5 hours", "3 days" */
export const timeLeft = (ms: number) => {
  const { count, word } = spanOf(ms);
  return `${count} ${word}`;
};

/** The ring empties over half an hour, half a day, two days or a week: the shortest that still holds the time left. */
const RING_SPANS = [30 * MIN, 12 * HOUR, 2 * DAY, 7 * DAY];
const shareLeft = (ms: number) => {
  const span = RING_SPANS.find((s) => ms <= s);
  return span ? Math.max(0.03, ms / span) : 1;
};

const countdown = (ms: number) => {
  const { count, word } = spanOf(ms);
  return { figure: String(count), unit: `${word} left`, share: shareLeft(ms) };
};

const FULL_RING = { share: 1 };

/** What an alarm shows, on its own screen and in a list. */
export const alarmFace = (alarm: ChecklistAlarm, now: number): AlarmFace => {
  const toClose = new Date(alarm.closesAt).getTime() - now;
  const end = describeInstanceEnd(new Date(alarm.closesAt).getTime());
  if (alarm.asHead) {
    return {
      tone: 'late',
      ...countdown(toClose),
      line: `Your team missed this critical ${runNoun(alarm)}. You can complete it until ${end}.`,
      brief: `Missed by your team, ${timeLeft(toClose)} left`,
    };
  }
  if (alarm.late && alarm.staysOpen) {
    return { tone: 'late', figure: 'Late', unit: 'still open', ...FULL_RING, line: 'It stays open until you submit it.', brief: 'Late, still open' };
  }
  if (alarm.late) {
    return { tone: 'late', ...countdown(toClose), line: `This is late. Fill it by ${end}.`, brief: `Late, ${timeLeft(toClose)} left` };
  }
  if (alarm.kind === 'CLOSING') {
    const deadline = new Date(alarm.deadlineAt);
    const toDeadline = deadline.getTime() - now;
    return { tone: 'soon', ...countdown(toDeadline), line: `Closes at ${clockText(deadline)}`, brief: `Closes in ${timeLeft(toDeadline)}` };
  }
  return { tone: 'due', figure: 'Due', unit: 'today', ...FULL_RING, line: 'Finish it today to stay on time', brief: 'Due today' };
};

export const questionsLeft = (n: number) => `${n} ${plural(n, 'question')} left`;

const URGENCY: Record<AlarmTone, number> = { soon: 0, late: 1, due: 2 };

/** Most urgent first: one about to close, then late ones, then ones due today; the earliest end first within each. */
export const byAlarmUrgency = (now: number) => (a: ChecklistAlarm, b: ChecklistAlarm) =>
  URGENCY[alarmFace(a, now).tone] - URGENCY[alarmFace(b, now).tone] || a.closesAt.localeCompare(b.closesAt);

export interface SnoozeOption {
  choice: AlarmSnoozeChoice;
  /** "In 30 min" */
  label: string;
  /** "5:12 pm". Left out when this server does not say when tomorrow's first alarm is. */
  when?: string;
}

const SNOOZE_MS: Partial<Record<AlarmSnoozeChoice, number>> = { '10m': 10 * MIN, '30m': 30 * MIN, '2h': 2 * HOUR };
const SNOOZE_LABEL: Record<AlarmSnoozeChoice, string> = { '10m': 'In 10 min', '30m': 'In 30 min', '2h': 'In 2 hours', tomorrow: 'Tomorrow' };

/** "5:12 pm", with the day in front when it is not today. */
export const ringText = (at: Date, now: number) =>
  at.toDateString() === new Date(now).toDateString() ? clockText(at) : `${dayText(at)}, ${clockText(at)}`;

/** The snoozes that still ring before it is too late. */
export const snoozeOptions = (alarm: ChecklistAlarm, now: number): SnoozeOption[] => {
  const limit = new Date(alarm.kind === 'CLOSING' && !alarm.late ? alarm.deadlineAt : alarm.closesAt).getTime();
  return alarm.snoozeChoices.flatMap((choice) => {
    const wait = SNOOZE_MS[choice];
    const at = wait ? now + wait : alarm.tomorrowAt ? new Date(alarm.tomorrowAt).getTime() : null;
    if (at !== null && at >= limit) return [];
    return [{ choice, label: SNOOZE_LABEL[choice], when: at === null ? undefined : ringText(new Date(at), now) }];
  });
};
