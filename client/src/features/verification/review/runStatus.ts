import { Check, CircleSlash, Clock3, Hourglass, Undo2 } from 'lucide-react';
import type { PhoneStatus } from '../../tasks/phone/phoneTaskDisplay';
import type { ResponseState } from '../responseState';

export type RunStatus = ResponseState | 'waiting';

/** The small badge on a run's avatar. */
export const RUN_STATUS: Record<RunStatus, PhoneStatus> = {
  waiting: { label: 'Waiting for you', icon: Hourglass, tone: 'bg-status-verify' },
  approved: { label: 'Approved', icon: Check, tone: 'bg-success-strong' },
  submitted: { label: 'Finished', icon: Check, tone: 'bg-success-strong' },
  sent_back: { label: 'Sent back', icon: Undo2, tone: 'bg-gold-deep' },
  with_head: { label: 'With the team head', icon: Hourglass, tone: 'bg-solid-muted' },
  with_pc: { label: 'With the final check', icon: Hourglass, tone: 'bg-solid-muted' },
  missed: { label: 'Missed', icon: CircleSlash, tone: 'bg-alert' },
};

/** On the head who has kept work waiting too long. */
export const LATE_HEAD: PhoneStatus = { label: 'Late', icon: Clock3, tone: 'bg-alert' };
