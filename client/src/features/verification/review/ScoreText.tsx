import { cn } from '@/lib/utils';
import { pctText, scoreTone } from '../../attention/attentionDisplay';

/** A run's score in its own colour. Nothing where the run is not scored. */
export const ScoreText = ({ score }: { score: number | null }) => (
  score === null ? null : <span className={cn('shrink-0 text-base font-display font-bold tabular-nums', scoreTone(score))}>{pctText(score)}</span>
);
