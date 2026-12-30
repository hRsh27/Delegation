import { cn } from '@/lib/utils';
import { useNow } from '../../lib/useNow';
import { formatSpan, type Completion, type Compliance, type ItemScore } from '../../lib/itemScore';

interface ItemScoreCardProps {
  scoreAt: (now: number) => ItemScore;
  noun: string;
}

type StatTone = 'plain' | 'good' | 'bad' | 'quiet';
type Figure = { value: string; tone: StatTone };

const COMPLETION: Record<Completion, Figure> = {
  done: { value: 'Done', tone: 'good' },
  not_done: { value: 'Not done', tone: 'bad' },
  not_counted: { value: 'Not yet', tone: 'quiet' },
};

const COMPLIANCE: Record<Compliance, Figure> = {
  on_time: { value: 'On time', tone: 'good' },
  late: { value: 'Late', tone: 'bad' },
  missed: { value: 'Missed', tone: 'bad' },
  reopened: { value: 'Reopened', tone: 'bad' },
  not_counted: { value: 'Not yet', tone: 'quiet' },
};

const timeFigure = ({ dueAt, finishedAt }: ItemScore & { dueAt: Date }, now: number): Figure & { label: string } => {
  const gap = (finishedAt?.getTime() ?? now) - dueAt.getTime();
  const value = formatSpan(gap);
  if (finishedAt) return gap <= 0 ? { label: 'Early by', value, tone: 'good' } : { label: 'Late by', value, tone: 'bad' };
  return gap <= 0 ? { label: 'Time left', value, tone: 'plain' } : { label: 'Overdue', value, tone: 'bad' };
};

const TONE: Record<StatTone, string> = {
  plain: 'text-text',
  good: 'text-success-strong dark:text-success',
  bad: 'text-alert dark:text-danger',
  quiet: 'text-text-muted',
};

const ScoreCell = ({ label, value, tone }: Figure & { label: string }) => (
  <div className="flex min-w-0 flex-col gap-0.5 px-2.5 py-2">
    <dt className="truncate t-meta text-text-muted">{label}</dt>
    <dd className={cn('truncate t-card font-display font-bold tabular-nums', TONE[tone])}>{value}</dd>
  </div>
);

export const ItemScoreCard = ({ scoreAt, noun }: ItemScoreCardProps) => {
  const now = useNow(30_000);
  const score = scoreAt(now);
  const { dueAt } = score;
  const time = dueAt && timeFigure({ ...score, dueAt }, now);
  return (
    <section aria-label="Score" className="flex flex-col gap-2">
      {score.scored && time ? (
        <dl className="grid grid-cols-3 divide-x divide-border/60 rounded-xl border border-border/60">
          <ScoreCell label="Completion" {...COMPLETION[score.completion]} />
          <ScoreCell label="Compliance" {...COMPLIANCE[score.compliance]} />
          <ScoreCell {...time} />
        </dl>
      ) : (
        <p className="t-meta text-text-muted">No due time, so this {noun} does not count in the scores.</p>
      )}
      {score.compliance === 'reopened' && (
        <p className="t-meta text-text-muted">Sent back {score.reopenCount === 1 ? 'once' : `${score.reopenCount} times`}, so it counts as not on time.</p>
      )}
    </section>
  );
};
