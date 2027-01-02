import { AlarmClockOff, CalendarClock, Clock, ShieldAlert, UserCheck } from 'lucide-react';
import { IconChip, StatusChip } from '../../../components';
import { dueTooltip, getInstanceView, isNotOpenYet, isUnderReview } from '../checklistDisplay';
import { standInLabel, standInOf } from '../standIn';
import { VeryCriticalChip } from './VeryCriticalChip';
import { RunVerificationChip } from './RunVerificationChip';
import type { ChecklistInstance } from '../../../api/checklistInstances';

interface RunStatusChipsProps {
  instance: ChecklistInstance;
  now: number;
  /** Off where a column of its own already shows the approval, such as the table. */
  withVerification?: boolean;
  /** Off where nothing beside the chips says the run is late, such as a list row. */
  lateShown?: boolean;
  /** Off where a line beside the chips already names who filled it for the person. */
  standInShown?: boolean;
}

/** Where a run stands, each fact said once: a finished run shows its approval in place of "Completed", an open one never says "Not submitted". */
export const RunStatusChips = ({ instance, now, withVerification = true, lateShown = withVerification, standInShown = true }: RunStatusChipsProps) => {
  const standIn = standInShown ? standInOf(instance) : null;
  const view = getInstanceView(instance, now);
  const { chipStatus, doneLate, inLateWindow, closed, closedAt, opensOn, dueInDays, isComplete, draft, overdue } = view;
  const reviewed = withVerification && isUnderReview(instance, view);
  const opensLabel = isNotOpenYet(view) ? `Opens ${opensOn}` : dueInDays !== null && !isComplete ? `Due in ${dueInDays}d` : null;
  // A draft's own chip is already red and says what is left. The late banner on the card already says "Overdue. Fill by", so the chip would only repeat it.
  const showStatus = !closed && !opensLabel && (reviewed ? overdue && !draft && !(inLateWindow && lateShown) : !inLateWindow || !lateShown);
  return (
    <>
      {instance.isVeryCritical && !isComplete && <VeryCriticalChip />}
      {instance.isCritical && !isComplete && <IconChip icon={ShieldAlert} tone="bg-priority-critical" label="Critical" title="The department head can complete it if it is missed" />}
      {doneLate && <IconChip icon={Clock} tone="bg-status-progress" label="Done late" />}
      {closed && <IconChip icon={AlarmClockOff} tone="bg-alert" label="Missed" title={closedAt ? `Missed, closed at ${closedAt}` : undefined} />}
      {opensLabel && <IconChip icon={CalendarClock} tone="bg-coral-500" label={opensLabel} />}
      {showStatus && <StatusChip status={chipStatus} title={dueTooltip(instance, chipStatus, now)} />}
      {reviewed && <RunVerificationChip instance={instance} />}
      {standIn && <IconChip icon={UserCheck} tone="bg-vivid-purple" label={standInLabel(standIn)} title={[standInLabel(standIn), standIn.reason].filter(Boolean).join('. ')} />}
    </>
  );
};
