import { AlarmClock, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router';
import { cn } from '@/lib/utils';
import { Button, Dropdown } from '../../../components';
import type { ChecklistAlarm } from '../../../api/checklistInstances';
import { AlarmRing } from './AlarmRing';
import { ALARM_FILL, ALARM_INK, alarmFace, questionsLeft, snoozeOptions } from './alarmStatus';
import { useSnoozeAlarm } from './useAlarms';

interface AlarmCardProps {
  alarm: ChecklistAlarm;
  now: number;
  /** One line with only Open, for the top of a list. */
  compact?: boolean;
  /** Runs before the checklist opens, such as closing the list this sits in. */
  onOpen?: () => void;
}

const ON_COLOUR = 'text-white border-transparent bg-white/20 hover:border-transparent hover:bg-white/30 focus-visible:ring-white focus-visible:ring-offset-0';

/** A ringing alarm on a page, in the alarm's own colour: how long is left, Snooze and Open. */
export const AlarmCard = ({ alarm, now, compact = false, onOpen }: AlarmCardProps) => {
  const navigate = useNavigate();
  const { snoozeFor, isPending } = useSnoozeAlarm();
  const face = alarmFace(alarm, now);
  const options = snoozeOptions(alarm, now);
  const open = () => {
    onOpen?.();
    navigate(`/checklists/${alarm.instanceId}`);
  };

  return (
    <section aria-label={`Alarm: ${alarm.title}`} className={cn('flex gap-3 rounded-2xl p-3 text-white sm:px-4', ALARM_FILL[face.tone], compact ? 'items-center' : 'flex-col sm:flex-row sm:items-center')}>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {compact ? <AlarmClock className="ml-1 size-6 shrink-0" aria-hidden="true" /> : (
          <AlarmRing share={face.share} thickness={9} className="size-14">
            {Number.isNaN(Number(face.figure)) ? <AlarmClock className="relative size-6" aria-hidden="true" /> : <span aria-hidden="true" className="relative text-lg leading-none font-bold tabular-nums">{face.figure}</span>}
          </AlarmRing>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="line-clamp-2 t-card font-display font-bold break-words">{alarm.title}</h2>
          <p className="t-meta font-medium text-white">{face.brief}{!compact && `. ${questionsLeft(alarm.openItems)}.`}</p>
        </div>
      </div>
      <div className={cn('flex shrink-0 items-center gap-2', !compact && 'max-sm:*:flex-1')}>
        {!compact && options.length > 0 && (
          <Dropdown
            title="Ring again"
            align="end"
            items={options.map(({ choice, label, when }) => ({ label, hint: when, onClick: () => snoozeFor(alarm.instanceId, choice) }))}
            trigger={<Button size="sm" variant="outline" disabled={isPending} className={ON_COLOUR}>Snooze <ChevronDown className="ml-1" aria-hidden="true" /></Button>}
          />
        )}
        <Button size="sm" onClick={open} className={cn('bg-white hover:bg-white/90 focus-visible:ring-white focus-visible:ring-offset-0', ALARM_INK[face.tone])}>{alarm.asHead ? 'Complete' : 'Open'}</Button>
      </div>
    </section>
  );
};
