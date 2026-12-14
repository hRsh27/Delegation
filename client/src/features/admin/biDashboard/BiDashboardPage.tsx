import { useMemo } from 'react';
import { BarChart3, Building2, Store, Trophy } from 'lucide-react';
import { DateRangePicker, PageHeader } from '../../../components';
import { useOrgCounts, useScoreReport } from '../../dashboard/scoreQueries';
import { useAnalyticsWindow } from '../analytics/useAnalyticsWindow';
import { useOverviewScoreWindow } from '../analytics/useOverviewScores';
import { previousWindow } from '../analytics/bi/biTimeUtils';
import { BiApprovals } from './BiApprovals';
import { BiKpis } from './BiKpis';
import { BiOutcomes } from './BiOutcomes';
import { BiPeople } from './BiPeople';
import { BiRankCard } from './BiRankCard';
import { BiTrendCard } from './BiTrendCard';
import { rankRows } from './biDashboardData';
import { useApprovalTat, useLeaveStats, useOrgScores, useOrgTrend, useStoreReport } from './useBiDashboard';

const retry = (query: { refetch: () => unknown }) => () => void query.refetch();

export const BiDashboardPage = () => {
  const { range, windowFrom, windowTo, handleRange } = useAnalyticsWindow();
  const win = useOverviewScoreWindow(windowFrom, windowTo);
  const prior = useMemo(() => (win ? previousWindow(win.from, win.to) : null), [win]);

  const scores = useOrgScores(win);
  const priorScores = useOrgScores(prior);
  const trend = useOrgTrend(win);
  const report = useScoreReport(win?.from, win?.to);
  const stores = useStoreReport(win);
  const approvals = useApprovalTat(win);
  const counts = useOrgCounts();
  const leave = useLeaveStats(win);

  const departments = useMemo(() => rankRows(report.data?.departments ?? []), [report.data]);
  const people = useMemo(() => rankRows(report.data?.people ?? [], (r) => r.department || undefined), [report.data]);
  const storeRows = useMemo(() => rankRows(stores.data ?? []), [stores.data]);

  return (
    <div className="flex flex-col gap-4 pt-2.5 sm:gap-6">
      <PageHeader
        icon={BarChart3}
        title="BI Dashboard"
        subtitle={win ? `Every module, ${win.label.toLowerCase()}` : 'Every module at a glance'}
        actions={<DateRangePicker value={range} onChange={handleRange} placeholder="Pick dates" className="w-full sm:w-64" />}
      />
      <BiKpis current={scores.data} previous={priorScores.data} loading={scores.isPending} error={scores.isError} onRetry={retry(scores)} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <BiTrendCard trend={trend.data} loading={trend.isPending} error={trend.isError} onRetry={retry(trend)} />
        <BiOutcomes scores={scores.data} loading={scores.isPending} error={scores.isError} onRetry={retry(scores)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <BiRankCard icon={Building2} title="Departments" hint="Overall score, best and weakest" noun="departments" rows={departments} loading={report.isPending} error={report.isError} onRetry={retry(report)} />
        <BiRankCard icon={Store} title="Stores" hint="Overall score, best and weakest" noun="stores" rows={storeRows} loading={stores.isPending} error={stores.isError} onRetry={retry(stores)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <BiApprovals data={approvals.data} loading={approvals.isPending} error={approvals.isError} onRetry={retry(approvals)} />
        <BiPeople counts={counts.data} leave={leave.data} loading={counts.isPending || leave.isPending} error={counts.isError || leave.isError} onRetry={() => { void counts.refetch(); void leave.refetch(); }} />
      </div>
      <BiRankCard icon={Trophy} title="People" hint="Overall score, people with work due in the period" noun="people" rows={people} loading={report.isPending} error={report.isError} onRetry={retry(report)} />
    </div>
  );
};
