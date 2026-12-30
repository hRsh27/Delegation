import { formatDateLocal, formatPeriodSpan, formatTimeOnly } from '../checklist/checklistDisplay';
import { filledByText } from '../checklist/standIn';
import type { ChecklistRow } from './verificationModel';

/** Who sent the run and when, on one line. */
export const sentLine = ({ instance, storeName, assigneeNames }: ChecklistRow): string => {
  const period = formatPeriodSpan(instance);
  const day = instance.submittedAt ? formatDateLocal(instance.submittedAt) : null;
  return [
    filledByText(instance, assigneeNames),
    storeName,
    instance.submittedAt && `Sent ${day}, ${formatTimeOnly(instance.submittedAt)}`,
    period !== day && `for ${period}`,
  ].filter(Boolean).join(' · ');
};
