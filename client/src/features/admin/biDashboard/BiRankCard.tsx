import { Building2, CircleAlert, Trophy, type LucideIcon } from 'lucide-react';
import { EmptyState, Skeleton } from '../../../components';
import { cn } from '@/lib/utils';
import { BiCard, BiState } from './BiCard';
import { BiPill, ScorePill } from './BiPill';
import { scoreFill, splitRank, type RankRow } from './biDashboardData';

interface RankListProps {
  leading: boolean;
  rows: RankRow[];
  startAt: (i: number) => number;
}

const RankList = ({ leading, rows, startAt }: RankListProps) => (
  <div className="flex min-w-0 flex-col gap-3">
    <div>
      {leading
        ? <BiPill tone="good" icon={Trophy}>Leading</BiPill>
        : <BiPill tone="bad" icon={CircleAlert}>Needs attention</BiPill>}
    </div>
    <ol className="flex flex-col gap-3">
      {rows.map((row, i) => (
        <li key={row.id} className="flex min-w-0 items-start gap-2">
          <span className="t-meta flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-surface-hover font-display font-bold tabular-nums text-text-secondary">
            {startAt(i)}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="t-card line-clamp-2 flex-1 font-display font-semibold leading-snug text-text">{row.name}</span>
              <ScorePill score={row.score} />
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover" aria-hidden>
              <span className={cn('block h-full rounded-full', scoreFill(row.score))} style={{ width: `${Math.max(2, Math.min(100, row.score))}%` }} />
            </div>
            {row.meta && <div className="flex"><BiPill tone="neutral" icon={Building2}>{row.meta}</BiPill></div>}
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
    <div className="flex flex-col gap-3" role="status" aria-label={`Loading ${noun}`}>
      {Array.from({ length: size }).map((_, i) => <Skeleton key={i} className="h-10 rounded-xl" />)}
    </div>
  );
  return (
    <BiCard icon={icon} title={title} hint={hint} action={rows.length > 0 ? <BiPill tone="neutral">{rows.length} ranked</BiPill> : undefined}>
      <BiState loading={loading} error={error} onRetry={onRetry} skeleton={skeleton}>
        {rows.length === 0 ? (
          <EmptyState icon={icon} title={`No ${noun} to rank`} description="Rankings show once work falls due in this period." size="compact" />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
            <RankList leading rows={top} startAt={(i) => i + 1} />
            {bottom.length > 0 && <RankList leading={false} rows={bottom} startAt={(i) => rows.length - i} />}
          </div>
        )}
      </BiState>
    </BiCard>
  );
};
