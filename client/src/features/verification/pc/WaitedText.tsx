import { cn } from '@/lib/utils';
import { formatWaiting } from '../verificationModel';
import { isOverDay } from './pcQueue';

/** How long the sender has been waiting for an answer, red once it is more than a day. */
export const WaitedText = ({ since, now }: { since: number; now: number }) => (
  <span className={cn('t-meta tabular-nums', isOverDay({ since }, now) ? 'font-semibold text-alert dark:text-danger' : 'text-text-muted')}>
    Waiting {formatWaiting(since, now).replace('<1', 'less than 1')}
  </span>
);
