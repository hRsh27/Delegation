import { clockText, dayText } from '../../../lib/dayText';
import { DAY_MS } from '../verificationModel';
import type { ChecklistGroup } from './checklistGroups';

/** When the newest response came in: "Sent yesterday, 7:00 pm". */
export const groupSentText = ({ lastSentAt }: Pick<ChecklistGroup, 'lastSentAt'>, now: number): string | null => {
  if (!lastSentAt) return null;
  const sent = new Date(lastSentAt);
  const isDay = (at: number) => sent.toDateString() === new Date(at).toDateString();
  const day = isDay(now) ? 'today' : isDay(now - DAY_MS) ? 'yesterday' : dayText(sent);
  return `Sent ${day}, ${clockText(sent)}`;
};
