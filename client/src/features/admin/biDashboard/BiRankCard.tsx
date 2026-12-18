import { Building2, CircleAlert, Trophy, type LucideIcon } from 'lucide-react';
import { EmptyState, Skeleton } from '../../../components';
import { cn } from '@/lib/utils';
import { BiCard, BiState } from './BiCard';
import { BiPill, ScorePill } from './BiPill';
import { scoreFill, splitRank, type RankRow } from './biDashboardData';

const ROW = 'flex min-w-0 items-start gap-2';
const ROW_PICK =
  '-mx-2 w-[calc(100%+1rem)] cursor-pointer rounded-xl px-2 py-1.5 text-left outline-none transition-colors duration-150 ease-out hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500 pointer-coarse:min-h-11 motion-reduce:transition-none';
const ROW_PICKED = 'bg-primary-500/10 hover:bg-primary-500/15 dark:bg-primary-500/15';
const ROW_MINE = '-mx-2 rounded-xl px-2 py-1.5 bg-primary-500/10 dark:bg-primary-500/15';

interface RankItemProps {
  row: RankRow;
  place: number;
  picked: boolean;
  onPick?: (id: string) => void;
}

const RankItem = ({ row, place, picked, onPick }: RankItemProps) => {
  const body = (
    <>
      <span className="t-meta flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-surface-hover font-display font-bold tabular-nums text-text-secondary">
        {place}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="t-card line-clamp-2 flex-1 font-display font-semibold leading-snug text-text">{row.name}</span>
          <ScorePill score={row.score} />
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover" aria-hidden>
          <span className={cn('block h-full rounded-full transition-[width] duration-250 ease-out motion-reduce:transition-none', scoreFill(row.score))} style={{ width: `${Math.max(2, Math.min(100, row.score))}%` }} />
        </div>
        {row.meta && <div className="flex"><BiPill tone="neutral" icon={Building2}>{row.meta}</BiPill></div>}
      </div>
    </>
  );
  if (!onPick) return <li className={cn(ROW, picked && ROW_MINE)} aria-current={picked || undefined}>{body}</li>;
  return (
    <li className="flex min-w-0">
      <button type="button" onClick={() => onPick(row.id)} aria-pressed={picked} className={cn(ROW, ROW_PICK, picked && ROW_PICKED)}>
        {body}
      </button>
    </li>
  );
};

interface RankListProps {
  leading: boolean;
  rows: RankRow[];
  startAt: (i: number) => number;
  pickedId?: string;
  onPick?: (id: string) => void;
}

const RankList = ({ leading, rows, startAt, pickedId, onPick }: RankListProps) => (
  <div className="flex min-w-0 flex-col gap-3">
    <div>
      {leading
        ? <BiPill tone="good" icon={Trophy}>Leading</BiPill>
        : <BiPill tone="bad" icon={CircleAlert}>Needs attention</BiPill>}
    </div>
    <ol className={cn('flex flex-col', onPick ? 'gap-1' : 'gap-3')}>
      {rows.map((row, i) => <RankItem key={row.id} row={row} place={startAt(i)} picked={row.id === pickedId} onPick={onPick} />)}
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
  /** The row the page is filtered to, shown as picked. */
  pickedId?: string;
  /** Rows become buttons that filter the whole page to that row. */
  onPick?: (id: string) => void;
  loading: boolean;
  updating?: boolean;
  error: boolean;
  onRetry: () => void;
}

export const BiRankCard = ({ icon, title, hint, noun, rows, size = 5, pickedId, onPick, loading, updating, error, onRetry }: BiRankCardProps) => {
  const { top, bottom } = splitRank(rows, size);
  const skeleton = (
    <div className="flex flex-col gap-3" role="status" aria-label={`Loading ${noun}`}>
      {Array.from({ length: size }).map((_, i) => <Skeleton key={i} className="h-10 rounded-xl" />)}
    </div>
  );
  return (
    <BiCard icon={icon} title={title} hint={hint} updating={updating} action={rows.length > 0 ? <BiPill tone="neutral">{rows.length} ranked</BiPill> : undefined}>
      <BiState loading={loading} error={error} onRetry={onRetry} skeleton={skeleton}>
        {rows.length === 0 ? (
          <EmptyState icon={icon} title={`No ${noun} to rank`} description="Rankings show once work falls due in this period." size="compact" />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
            <RankList leading rows={top} startAt={(i) => i + 1} pickedId={pickedId} onPick={onPick} />
            {bottom.length > 0 && <RankList leading={false} rows={bottom} startAt={(i) => rows.length - i} pickedId={pickedId} onPick={onPick} />}
          </div>
        )}
      </BiState>
    </BiCard>
  );
};
