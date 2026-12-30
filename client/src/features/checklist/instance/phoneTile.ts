import type { ChecklistInstance } from '../../../api/checklistInstances';
import { formatDateTime, formatDueShort, formatPeriodSpan, isNotOpenYet, runCadenceLabel, type InstanceView } from '../checklistDisplay';
import { isDatedRecurrence } from '../recurrenceRegistry';

interface PhoneWhen {
  text: string;
  late: boolean;
}

/** The one date or time a phone tile keeps: until when a late run can be filled, when it was sent, when it is due, or its day. */
export const phoneWhen = (run: ChecklistInstance, view: InstanceView, showsSent: boolean): PhoneWhen => {
  if (view.inLateWindow) return { text: view.lateUntil ? `Fill by ${view.lateUntil}` : 'Open until it is submitted', late: true };
  if (showsSent && run.submittedAt) return { text: `Sent ${formatDateTime(run.submittedAt)}`, late: false };
  const day = formatPeriodSpan(run, true);
  if (view.isComplete || view.closed || isNotOpenYet(view)) return { text: day, late: false };
  if (isDatedRecurrence(run.recurrence)) return { text: `Due ${day}`, late: false };
  const due = formatDueShort(run);
  return { text: due ? `${day}, due ${due}` : day, late: false };
};

/** "Weekly" or "Daily audit". A plain daily checklist is the usual kind, so a phone tile does not name it. */
export const phoneCadence = (run: ChecklistInstance): string | null => {
  const label = runCadenceLabel(run);
  return label === 'Daily' ? null : label;
};
