import { lazy, Suspense, useMemo } from 'react';
import { BarChart3, CalendarRange } from 'lucide-react';
import type { MatrixResponse } from '../../../api/scores';
import { bucketText } from '../analytics/bi/biTimeUtils';
import { EmptyState, Skeleton } from '../../../components';
import { MODULE_LABEL } from '../../../lib/scoreLabels';
import type { TrendSeries } from '../analytics/ReportTrendChart';
import { BiCard, BiState } from './BiCard';
import { BiPill } from './BiPill';
import { MODULE_COLOR, MODULES_FOR, OVERALL_COLOR, type BiModule } from './biDashboardData';

const ReportTrendChart = lazy(() => import('../analytics/ReportTrendChart'));

const OVERALL: TrendSeries = { key: 'overall', label: 'Overall', color: OVERALL_COLOR };

const moduleSeries = (module: BiModule): TrendSeries[] => MODULES_FOR[module].map((m) => ({ key: m, label: MODULE_LABEL[m], color: MODULE_COLOR[m] }));

/** Lines for the switch's choice: overall plus every module, or the one module alone. */
const SERIES: Record<BiModule, TrendSeries[]> = {
  all: [OVERALL, ...moduleSeries('all')],
  checklist: moduleSeries('checklist'),
  ticket: moduleSeries('ticket'),
  delegation: moduleSeries('delegation'),
};

const HINT: Record<BiModule, string> = {
  all: 'Overall or one module at a time, over the period',
  checklist: 'Checklists score, over the period',
  ticket: 'Tickets score, over the period',
  delegation: 'Delegations score, over the period',
};

const PERIOD_WORD = { day: 'day', week: 'week', month: 'month' } as const;

const chartSkeleton = <Skeleton className="h-64 w-full rounded-xl" />;

interface BiTrendCardProps {
  trend?: MatrixResponse;
  module: BiModule;
  loading: boolean;
  updating?: boolean;
  error: boolean;
  onRetry: () => void;
}

export const BiTrendCard = ({ trend, module, loading, updating, error, onRetry }: BiTrendCardProps) => {
  const data = useMemo(
    () => (trend?.total.cells ?? []).map((cell, i) => ({
      bucket: bucketText(trend!.period, trend!.buckets[i]),
      overall: cell.totalDue > 0 ? cell.overall : null,
      checklist: cell.checklist.due > 0 ? cell.checklist.score : null,
      ticket: cell.ticket.due > 0 ? cell.ticket.score : null,
      delegation: cell.delegation.due > 0 ? cell.delegation.score : null,
    })),
    [trend],
  );
  const series = SERIES[module];
  const hasData = data.some((row) => series.some((s) => row[s.key as keyof typeof row] != null));
  return (
    <BiCard icon={BarChart3} title="Score trend" hint={HINT[module]} updating={updating}
      action={trend ? <BiPill tone="brand" icon={CalendarRange}>By {PERIOD_WORD[trend.period]}</BiPill> : undefined}>
      <BiState loading={loading} error={error} onRetry={onRetry} skeleton={chartSkeleton}>
        {hasData ? (
          <Suspense fallback={chartSkeleton}>
            <ReportTrendChart key={module} data={data} series={series} groupBy={trend?.period === 'day' ? 'day' : 'year'} valueSuffix="%" yDomain={[0, 100]} legendOnly chartType="bar" />
          </Suspense>
        ) : (
          <EmptyState icon={BarChart3} title="No scored work yet" description="Pick a longer period to see how the scores move." />
        )}
      </BiState>
    </BiCard>
  );
};
