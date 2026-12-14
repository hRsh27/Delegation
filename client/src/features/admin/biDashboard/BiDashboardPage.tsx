import { useCallback, useMemo } from 'react';
import { BarChart3, Building2, Store, Trophy } from 'lucide-react';
import { PageHeader } from '../../../components';
import { useDepartmentsQuery, useStoresQuery } from '../../tickets/hook';
import { previousWindow } from '../analytics/bi/biTimeUtils';
import { useAnalyticsWindow } from '../analytics/useAnalyticsWindow';
import { useOverviewScoreWindow } from '../analytics/useOverviewScores';
import { BiApprovals } from './BiApprovals';
import { BiKpis } from './BiKpis';
import { BiOutcomes } from './BiOutcomes';
import { BiPeople } from './BiPeople';
import { BiRankCard } from './BiRankCard';
import { BiScopeBar } from './BiScopeBar';
import { BiTrendCard } from './BiTrendCard';
import { rankRows, withWork } from './biDashboardData';
import { useApprovalTat, useLeaveStats, useScopedExplorer, useScopedTrend, type BiScope } from './useBiDashboard';

const retry = (query: { refetch: () => unknown }) => () => void query.refetch();
const failed = (query: { isError: boolean; data?: unknown }) => query.isError && !query.data;

export const BiDashboardPage = () => {
  const { params, patch, range, windowFrom, windowTo, handleRange } = useAnalyticsWindow();
  const win = useOverviewScoreWindow(windowFrom, windowTo);
  const prior = useMemo(() => (win ? previousWindow(win.from, win.to) : null), [win]);

  const storeId = params.get('store') ?? '';
  const departmentId = params.get('dept') ?? '';
  const scope = useMemo<BiScope>(() => ({ storeId, departmentId }), [storeId, departmentId]);
  const { data: stores } = useStoresQuery(true);
  const { data: departments } = useDepartmentsQuery(true);
  const storeOptions = useMemo(() => (stores ?? []).map((s) => ({ value: s.id, label: s.name })), [stores]);
  const departmentOptions = useMemo(() => (departments ?? []).map((d) => ({ value: d.id, label: d.name })), [departments]);
  const storeName = storeOptions.find((o) => o.value === storeId)?.label;
  const departmentName = departmentOptions.find((o) => o.value === departmentId)?.label;
  const scopeLabel = [storeName, departmentName].filter(Boolean).join(' · ') || undefined;

  const onFilter = useCallback((next: { store?: string; dept?: string }) => patch({ ...next }), [patch]);
  const onClear = useCallback(() => patch({ store: null, dept: null }), [patch]);

  // A store picked: ranking stores is one row, so that card steps aside. Same for departments.
  const showStores = !storeId;
  const showDepartments = !departmentId;

  const byDepartment = useScopedExplorer(win, scope, 'department');
  const priorTotal = useScopedExplorer(prior, scope, 'department');
  const byStore = useScopedExplorer(win, scope, 'store');
  const byPerson = useScopedExplorer(win, scope, 'person');
  const trend = useScopedTrend(win, scope);
  const approvals = useApprovalTat(win, scope);
  const leave = useLeaveStats(win, scope);

  const total = byDepartment.data?.total;
  const departmentRows = useMemo(() => rankRows(byDepartment.data?.rows ?? []), [byDepartment.data]);
  const storeRows = useMemo(() => rankRows(byStore.data?.rows ?? []), [byStore.data]);
  const people = useMemo(
    () => rankRows(byPerson.data?.rows ?? [], (r) => (departmentId ? undefined : r.departmentName || undefined)),
    [byPerson.data, departmentId],
  );

  return (
    <div className="flex flex-col gap-4 pt-2.5 sm:gap-6">
      <PageHeader icon={BarChart3} title="BI Dashboard" subtitle={scopeLabel ?? 'Every module, every store'} />
      <BiScopeBar
        stores={storeOptions}
        departments={departmentOptions}
        storeId={storeId}
        departmentId={departmentId}
        range={range}
        onFilter={onFilter}
        onClear={onClear}
        onRange={handleRange}
      />
      <BiKpis current={total} previous={priorTotal.data?.total} loading={byDepartment.isPending} error={failed(byDepartment)} onRetry={retry(byDepartment)} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <BiTrendCard trend={trend.data} loading={trend.isPending} error={failed(trend)} onRetry={retry(trend)} />
        <BiOutcomes total={total} loading={byDepartment.isPending} error={failed(byDepartment)} onRetry={retry(byDepartment)} />
      </div>
      {(showDepartments || showStores) && (
        <div className={showDepartments && showStores ? 'grid gap-4 lg:grid-cols-2' : 'grid gap-4'}>
          {showDepartments && (
            <BiRankCard
              icon={Building2}
              title="Departments"
              hint={storeName ? `Departments inside ${storeName}` : 'Overall score, best and weakest'}
              noun="departments"
              rows={departmentRows}
              loading={byDepartment.isPending}
              error={failed(byDepartment)}
              onRetry={retry(byDepartment)}
            />
          )}
          {showStores && (
            <BiRankCard
              icon={Store}
              title="Stores"
              hint={departmentName ? `${departmentName} in each store` : 'Overall score, best and weakest'}
              noun="stores"
              rows={storeRows}
              loading={byStore.isPending}
              error={failed(byStore)}
              onRetry={retry(byStore)}
            />
          )}
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <BiApprovals data={approvals.data} loading={approvals.isPending} error={failed(approvals)} onRetry={retry(approvals)} />
        <BiPeople
          leave={leave.data}
          storesWithWork={byStore.data ? withWork(byStore.data.rows) : undefined}
          departmentsWithWork={byDepartment.data ? withWork(byDepartment.data.rows) : undefined}
          scopeLabel={scopeLabel}
          loading={leave.isPending}
          error={failed(leave)}
          onRetry={retry(leave)}
        />
      </div>
      <BiRankCard
        icon={Trophy}
        title="People"
        hint={scopeLabel ? `${scopeLabel}: people with work due` : 'Overall score, people with work due in the period'}
        noun="people"
        rows={people}
        loading={byPerson.isPending}
        error={failed(byPerson)}
        onRetry={retry(byPerson)}
      />
    </div>
  );
};
