import type { LucideIcon } from 'lucide-react';
import { EmptyState, Skeleton } from '../../../components';
import { cn } from '@/lib/utils';
import { formatPercent } from '../analytics/analyticsDisplay';
import { BiCard, BiState } from './BiCard';
import { scoreFill, scoreTone, splitRank, type RankRow } from './biDashboardData';

const RankList = ({ title, rows, startAt, descending }: { title: string; rows: RankRow[]; startAt: (i: number) => number; descending?: boolean }) => (
  <div className="flex min-w-0 flex-col gap-2">
    <h3 className="t-meta font-semibold text-text-secondary">{title}</h3>
    <ol className="flex flex-col gap-2">
      {rows.map((row, i) => (
        <li key={row.id} className="flex min-w-0 items-center gap-2">
          <span className={cn('t-meta flex size-6 shrink-0 items-center justify-center rounded-full font-semibold tabular-nums', descending ? 'bg-danger/10 text-danger' : 'bg-success/10 text-success')}>
            {startAt(i)}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="t-card line-clamp-2 flex-1 font-semibold leading-snug text-text">{row.name}</span>
              <span className={cn('t-card shrink-0 font-bold tabular-nums', scoreTone(row.score))}>{formatPercent(row.score)}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
              <span className={cn('block h-full rounded-full', scoreFill(row.score))} style={{ width: `${Math.max(2, Math.min(100, row.score))}%` }} />
            </div>
            {row.meta && <span className="t-meta line-clamp-1 text-text-muted">{row.meta}</span>}
          </div>
        </li>
      ))}
    </ol>
  </div>
);

interface BiRankCardProps {
  icon: LucideIcon;
  title: string;
  hint: string;
  noun: string;
  rows: RankRow[];
  size?: number;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export const BiRankCard = ({ icon, title, hint, noun, rows, size = 5, loading, error, onRetry }: BiRankCardProps) => {
  const { top, bottom } = splitRank(rows, size);
  const skeleton = (
    <div className="flex flex-col gap-2" role="status" aria-label={`Loading ${noun}`}>
      {Array.from({ length: size }).map((_, i) => <Skeleton key={i} className="h-10 rounded-xl" />)}
    </div>
  );
  return (
    <BiCard icon={icon} title={title} hint={hint}>
      <BiState loading={loading} error={error} onRetry={onRetry} skeleton={skeleton}>
        {rows.length === 0 ? (
          <EmptyState icon={icon} title={`No ${noun} to rank`} description="Rankings show once work falls due in this period." size="compact" />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <RankList title="Leading" rows={top} startAt={(i) => i + 1} />
            {bottom.length > 0 && <RankList title="Needs attention" rows={bottom} startAt={(i) => rows.length - i} descending />}
          </div>
        )}
      </BiState>
    </BiCard>
  );
};
