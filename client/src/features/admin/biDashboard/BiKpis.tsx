import { Gauge } from 'lucide-react';
import type { Scores } from '../../../api/scores';
import { InlineError, Skeleton } from '../../../components';
import { STAT_PHONE_CENTER, STAT_ROW_PHONE_CENTER } from '../../../components/statSurface';
import { MODULE_LABEL, type ScoreModule } from '../../../lib/scoreLabels';
import { useStatCountFormat } from '../../../lib/statCount';
import { cn } from '@/lib/utils';
import { formatPercent } from '../analytics/analyticsDisplay';
import { delta, MODULE_COLOR, MODULES, scoreTone } from './biDashboardData';
import { DeltaPill } from './BiPill';

interface KpiProps {
  label: string;
  score: number | null | undefined;
  previous: number | null | undefined;
  detail: string;
  color: string;
  icon?: boolean;
}

const Kpi = ({ label, score, previous, detail, color, icon }: KpiProps) => (
  <div className={cn('flex min-w-0 flex-col gap-2 rounded-2xl border border-border bg-surface p-3 sm:p-4', STAT_PHONE_CENTER)}>
    <div className={cn('flex items-center gap-1.5', STAT_ROW_PHONE_CENTER)}>
      {icon ? <Gauge className="size-4 shrink-0 text-text-secondary" aria-hidden /> : <span className="size-2 shrink-0 rounded-full" style={{ background: color }} aria-hidden />}
      <span className="t-meta font-display font-semibold text-text-secondary">{label}</span>
    </div>
    <div className={cn('flex flex-wrap items-center gap-x-2 gap-y-1', STAT_ROW_PHONE_CENTER)}>
      <span className={cn('t-stat tabular-nums', scoreTone(score))}>{formatPercent(score)}</span>
      <DeltaPill delta={delta(score, previous)} />
    </div>
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover" aria-hidden>
      <span className="block h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, score ?? 0))}%`, background: color }} />
    </div>
    <span className="t-meta text-text-muted">{detail}</span>
  </div>
);

interface BiKpisProps {
  current?: Scores;
  previous?: Scores;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

const doneOf = (scores: Scores, module: ScoreModule) => {
  const block = scores[module];
  return block.done ?? ('completed' in block ? block.completed : 0);
};

export const BiKpis = ({ current, previous, loading, error, onRetry }: BiKpisProps) => {
  const count = useStatCountFormat();
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" role="status" aria-label="Loading the scores">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
      </div>
    );
  }
  if (error || !current) return <InlineError message="The scores did not load." onRetry={onRetry} />;
  const totalDue = current.totalDue ?? MODULES.reduce((sum, m) => sum + current[m].due, 0);
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Kpi label="Overall score" score={current.overall} previous={previous?.overall} detail={`${count(totalDue)} items due`} color="var(--color-text)" icon />
      {MODULES.map((m) => (
        <Kpi
          key={m}
          label={MODULE_LABEL[m]}
          score={current[m].score}
          previous={previous?.[m].score}
          detail={`${count(doneOf(current, m))} of ${count(current[m].due)} done`}
          color={MODULE_COLOR[m]}
        />
      ))}
    </div>
  );
};
