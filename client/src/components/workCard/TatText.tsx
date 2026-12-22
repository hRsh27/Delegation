import { cn } from '@/lib/utils';
import type { TatState } from '../../lib/tat';
import { TAT_LOOK } from '../tatChip/tatLook';

const TAT_TEXT: Record<TatState, string> = {
  on_track: 'text-vivid-sky-text',
  due_today: 'text-gold-deep dark:text-gold',
  late: 'text-danger',
  done_on_time: 'text-success',
  done_late: 'text-status-progress',
  none: 'hidden',
};

/** The deadline state at the end of a work card: its icon and name in one colour, so "On track" reads as clearly as "Late". */
export const TatText = ({ state }: { state: TatState }) => {
  const { icon: Icon, label } = TAT_LOOK[state];
  return (
    <span className={cn('ml-auto inline-flex shrink-0 items-center gap-1 t-meta font-display font-bold', TAT_TEXT[state])}>
      <Icon size={14} strokeWidth={2.5} aria-hidden="true" />
      {label}
    </span>
  );
};
