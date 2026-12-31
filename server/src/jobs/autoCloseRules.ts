export const DEFAULT_AUTO_CLOSE_DAYS = 3;
export const MAX_AUTO_CLOSE_DAYS = 30;
export const MAX_AUTO_APPROVE_HOURS = 720;
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const APPROVAL_REMINDER_HOURS = 24;

export const autoCloseDaysFrom = (value: number | null | undefined): number | null => {
  if (value == null || !Number.isFinite(value)) return null;
  const days = Math.trunc(value);
  if (days <= 0) return null;
  return Math.min(days, MAX_AUTO_CLOSE_DAYS);
};

export const autoCloseCutoff = (now: Date, days: number): Date => new Date(now.getTime() - days * DAY_MS);

export const dayCount = (days: number): string => `${days} ${days === 1 ? 'day' : 'days'}`;

export const autoCloseNote = (days: number): string =>
  `Closed automatically. Nobody approved it within ${dayCount(days)}.`;

export const autoApproveHoursFrom = (value: number | null | undefined): number | null => {
  if (value == null || !Number.isFinite(value)) return null;
  const hours = Math.trunc(value);
  if (hours <= 0) return null;
  return Math.min(hours, MAX_AUTO_APPROVE_HOURS);
};

export const autoApproveCutoff = (now: Date, hours: number): Date => new Date(now.getTime() - hours * HOUR_MS);

export const hourCount = (hours: number): string => `${hours} ${hours === 1 ? 'hour' : 'hours'}`;

export const autoApproveNote = (hours: number): string =>
  `Nobody answered within ${hourCount(hours)}.`;

/** Approvers are reminded halfway when the automatic approval would otherwise come before the reminder. */
export const taskApprovalReminderHours = (autoApproveHours: number | null): number =>
  autoApproveHours ? Math.min(APPROVAL_REMINDER_HOURS, autoApproveHours / 2) : APPROVAL_REMINDER_HOURS;
