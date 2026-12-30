import { AlarmClock, Timer } from 'lucide-react';
import { IconChip } from '../../components';
import type { LeaveEntry } from '../../api/leave';
import { useSharedNow } from '../../lib/useSharedNow';
import { decisionTime } from './leaveDisplay';

/** The day approvers have to decide: what is left of it, or in red how far past it the request is. */
export const DecisionTimeChip = ({ entry }: { entry: LeaveEntry }) => {
  const time = decisionTime(entry, useSharedNow());
  return time && <IconChip icon={time.late ? AlarmClock : Timer} tone={time.late ? 'bg-alert' : 'bg-solid-muted'} label={time.text} title="Leave should be decided within a day" />;
};
