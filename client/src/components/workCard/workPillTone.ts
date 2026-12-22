export const WORK_PILL_TONE = {
  muted: 'bg-surface-hover text-text-muted',
  neutral: 'bg-surface-hover text-text-secondary',
  active: 'bg-primary-500/15 text-primary-700 dark:text-primary-300',
  review: 'bg-gold/15 text-gold-deep dark:text-gold',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-danger/15 text-danger',
  urgent: 'bg-danger text-white',
  priorityMedium: 'bg-priority-medium/10 text-priority-medium-ink',
  priorityHigh: 'bg-priority-high/10 text-priority-high-ink',
  priorityCritical: 'bg-priority-critical text-white',
} as const;

export type WorkPillTone = keyof typeof WORK_PILL_TONE;
