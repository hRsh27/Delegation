import { useMemo } from 'react';
import { AlarmClock } from 'lucide-react';
import { toast } from 'sonner';
import type { AlarmSnoozeChoice, ChecklistAlarm } from '../../../api/checklistInstances';
import { UNDO_TOAST } from '../../../components/ui/undoToast';
import { haptic } from '../../../lib/haptics';
import { useCancelSnoozeMutation, useMyChecklistAlarmsQuery, useSnoozeAlarmMutation } from '../hook';
import { byAlarmUrgency, ringText } from './alarmStatus';
import { answerAlarms } from './useAlarmTone';

const UNDO_MS = 8000;

/** This person's alarms that can still be answered, most urgent first, and the ones they put off. */
export const useMyAlarms = (now: number) => {
  const { data } = useMyChecklistAlarmsQuery();
  return useMemo(() => {
    const open = (data ?? []).filter((a) => new Date(a.closesAt).getTime() > now);
    const asleep = (a: ChecklistAlarm) => !!a.snoozedUntil && new Date(a.snoozedUntil).getTime() > now;
    return {
      ringing: open.filter((a) => !asleep(a)).sort(byAlarmUrgency(now)),
      snoozed: open.filter(asleep).sort((a, b) => a.snoozedUntil!.localeCompare(b.snoozedUntil!)),
    };
  }, [data, now]);
};

/** Puts an alarm off, says when it rings again, and lets the person take that back. */
export const useSnoozeAlarm = () => {
  const snooze = useSnoozeAlarmMutation();
  const cancel = useCancelSnoozeMutation();

  const snoozeFor = (instanceId: string, choice: AlarmSnoozeChoice) =>
    snooze.mutate({ id: instanceId, choice }, {
      onSuccess: ({ snoozedUntil }) => {
        answerAlarms([instanceId]);
        haptic('success');
        toast.success(`Rings again ${ringText(new Date(snoozedUntil), Date.now()).replace(/^\d/, (d) => `at ${d}`)}`, {
          ...UNDO_TOAST,
          icon: <AlarmClock className="size-4" aria-hidden="true" />,
          duration: UNDO_MS,
          action: { label: 'Undo', onClick: () => cancel.mutate(instanceId) },
        });
      },
    });

  return { snoozeFor, cancel: (instanceId: string) => cancel.mutate(instanceId), isPending: snooze.isPending || cancel.isPending };
};
