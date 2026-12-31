import { AlarmClockOff, CornerUpLeft, Eye, Layers, ShieldCheck } from 'lucide-react';

/** The same icons and colours as the status chips, so a filter and what it finds match. */
export const ALL_LOOK = { icon: Layers, tone: 'bg-primary-700 dark:bg-primary-600' };
export const PENDING_LOOK = { icon: Eye, tone: 'bg-status-verify' };
export const APPROVED_LOOK = { icon: ShieldCheck, tone: 'bg-success-strong' };
export const MISSED_LOOK = { icon: AlarmClockOff, tone: 'bg-coral-600' };
export const SENT_BACK_LOOK = { icon: CornerUpLeft, tone: 'bg-alert' };
