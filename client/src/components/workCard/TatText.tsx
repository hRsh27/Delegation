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

export const TatText = ({ state }: { state: TatState }) => (
  <span className={cn('ml-auto shrink-0 t-meta font-display font-bold', TAT_TEXT[state])}>{TAT_LOOK[state].label}</span>
);
