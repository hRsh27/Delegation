import type { ReactNode } from 'react';
import { AlarmClock, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ChecklistAlarm } from '../../../api/checklistInstances';
import { ALARM_FILL, alarmFace, ringText } from './alarmStatus';

interface AlarmRowProps {
  alarm: ChecklistAlarm;
  now: number;
  onOpen: () => void;
  /** A button at the end, instead of the arrow. */
  action?: ReactNode;
}

/** One alarm in a list: how urgent it is, or when it rings again. */
export const AlarmRow = ({ alarm, now, onOpen, action }: AlarmRowProps) => {
  const face = alarmFace(alarm, now);
  const again = alarm.snoozedUntil && new Date(alarm.snoozedUntil).getTime() > now ? new Date(alarm.snoozedUntil) : null;
  return (
    <li className="flex items-center gap-2 pr-3">
      <button
        type="button"
        onClick={onOpen}
        className="-ml-4 flex min-h-15 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2.5 pl-3.5 text-left outline-none transition-colors duration-150 ease-out hover:bg-surface-hover/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40"
      >
        <span aria-hidden="true" className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl text-white', again ? 'bg-solid-muted' : ALARM_FILL[face.tone])}>
          <AlarmClock size={18} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="line-clamp-2 t-card font-display font-semibold break-words text-text">{alarm.title}</span>
          <span className={cn('t-meta', !again && face.tone === 'late' ? 'font-semibold text-alert dark:text-danger' : 'text-text-muted')}>
            {again ? `Rings again ${ringText(again, now)}` : face.brief}
          </span>
        </span>
        {!action && <ChevronRight size={16} className="shrink-0 text-text-light" aria-hidden="true" />}
      </button>
      {action}
    </li>
  );
};
