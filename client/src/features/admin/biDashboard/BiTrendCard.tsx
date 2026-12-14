import { lazy, Suspense, useMemo } from 'react';
import { CalendarRange, LineChart } from 'lucide-react';
import type { ScoreTrend } from '../../../api/scores';
import { EmptyState, Skeleton } from '../../../components';
import { MODULE_LABEL } from '../../../lib/scoreLabels';
import type { TrendSeries } from '../analytics/ReportTrendChart';
import { BiCard, BiState } from './BiCard';
import { BiPill } from './BiPill';
import { MODULE_COLOR, MODULES } from './biDashboardData';

const ReportTrendChart = lazy(() => import('../analytics/ReportTrendChart'));

const SERIES: TrendSeries[] = [
  { key: 'overall', label: 'Overall', color: 'var(--color-text)' },
  ...MODULES.map((m) => ({ key: m, label: MODULE_LABEL[m], color: MODULE_COLOR[m] })),
];

const PERIOD_WORD = { day: 'day', week: 'week', month: 'month', quarter: 'quarter', year: 'year' } as const;

const chartSkeleton = <Skeleton className="h-64 w-full rounded-xl" />;

interface BiTrendCardProps {
  trend?: ScoreTrend;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export const BiTrendCard = ({ trend, loading, error, onRetry }: BiTrendCardProps) => {
  const data = useMemo(
    () => (trend?.buckets ?? []).map((b) => ({
      bucket: b.label,
      overall: b.overall ?? null,
      checklist: b.checklist.score,
      ticket: b.ticket.score,
      delegation: b.delegation.score,
    })),
    [trend],
  );
  const hasData = data.some((row) => row.overall != null || row.checklist != null || row.ticket != null || row.delegation != null);
  return (
    <BiCard icon={LineChart} title="Score trend" hint="Overall and each module, over the period"
      action={trend ? <BiPill tone="brand" icon={CalendarRange}>By {PERIOD_WORD[trend.period]}</BiPill> : undefined}>
      <BiState loading={loading} error={error} onRetry={onRetry} skeleton={chartSkeleton}>
        {hasData ? (
          <Suspense fallback={chartSkeleton}>
            <ReportTrendChart data={data} series={SERIES} groupBy={trend?.period === 'day' ? 'day' : 'year'} valueSuffix="%" yDomain={[0, 100]} legendOnly />
          </Suspense>
        ) : (
          <EmptyState icon={LineChart} title="No scored work yet" description="Pick a longer period to see how the scores move." />
        )}
      </BiState>
    </BiCard>
  );
};
