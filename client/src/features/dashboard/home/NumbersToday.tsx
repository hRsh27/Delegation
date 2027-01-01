import { Link } from 'react-router';
import { cn } from '@/lib/utils';
import { InlineError, Skeleton } from '../../../components';
import { RollingCount } from '../../../components/rollingCount';
import { useAuth } from '../../../context/AuthContext';
import { RoundIcon } from '../../workPage/RecordDetail';
import { WORK_KIND, type WorkKind } from '../../workPage/workKinds';
import type { DashboardSummaries } from '../useDashboardSummaries';
import { buildModuleRoute } from '../work/statTargets';
import { COUNT_FIELD, type ModuleKey, type StatusKey } from '../work/statsRegistry';
import { CARD_CLASS } from '@/components/card';

export type HomeScope = 'overall' | 'mine';

const COLUMNS: { key: Extract<StatusKey, 'pending' | 'delayed' | 'due' | 'completed'>; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'delayed', label: 'Late' },
  { key: 'due', label: 'On time' },
  { key: 'completed', label: 'Done' },
];

const ROWS: { kind: WorkKind; module: ModuleKey }[] = [
  { kind: 'ticket', module: 'tickets' },
  { kind: 'delegation', module: 'delegation' },
  { kind: 'checklist', module: 'checklist' },
  { kind: 'todo', module: 'todo' },
];

const CELL = 'px-1 text-center sm:w-[16%]';

interface NumbersTodayProps {
  kpi: DashboardSummaries['kpi'];
  scope: HomeScope;
}

/** How each kind of work stands today. Every number opens the list behind it. */
export const NumbersToday = ({ kpi, scope }: NumbersTodayProps) => {
  const { user } = useAuth();
  const isTeam = scope === 'overall';
  const sources = { tickets: kpi.tickets, delegation: kpi.tasks, checklist: isTeam ? kpi.scopeChecklistToday : kpi.checklistToday, todo: kpi.todos, approvals: undefined };
  // To-dos are private, so a team has none to count.
  const rows = ROWS.filter(({ kind }) => kind !== 'todo' || !isTeam);
  const countOf = (module: ModuleKey, key: StatusKey) => sources[module]?.data?.[COUNT_FIELD[key] as 'pending'] ?? 0;
  const failed = rows.filter(({ module }) => sources[module]?.isError);
  const loading = rows.some(({ module }) => sources[module]?.isPending);
  const totalOf = (key: (typeof COLUMNS)[number]['key']) => rows.reduce((sum, { module }) => sum + countOf(module, key), 0);
  const ctx = { scope: isTeam ? ('visible' as const) : ('mine' as const), team: isTeam, userId: user?.id };

  return (
    <section aria-labelledby="numbers-heading" className="flex flex-col gap-1.5">
      <h2 id="numbers-heading" className="px-1 t-meta font-display font-semibold text-text-secondary xl:sr-only">Numbers today</h2>
      <table className={cn(CARD_CLASS, 'w-full xl:flex-1')}>
        <thead>
          <tr className="h-9 t-meta font-display text-text-muted">
            <th scope="col"><span className="sr-only">Kind of work</span></th>
            {COLUMNS.map(({ key, label }) => <th key={key} scope="col" className={cn(CELL, 'font-medium whitespace-nowrap')}>{label}</th>)}
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-border/50 max-sm:hidden">
            <th scope="row" className="py-3 pl-3 text-left t-card font-display font-semibold text-text">All work</th>
            {COLUMNS.map(({ key }) => {
              const total = totalOf(key);
              return (
                <td key={key} className={cn(CELL, 't-figure font-display font-bold', total ? (key === 'delayed' ? 'text-alert dark:text-danger' : 'text-text') : 'text-text-light')}>
                  {loading ? <Skeleton className="mx-auto h-8 w-10" /> : <RollingCount value={total} />}
                </td>
              );
            })}
          </tr>
          {rows.map(({ kind, module }) => {
            const { label, icon, tone } = WORK_KIND[kind];
            const source = sources[module];
            return (
              <tr key={kind} className="border-t border-border/50">
                <th scope="row" className="py-2 pl-3 text-left">
                  <span className="flex items-center gap-2 t-card font-display font-medium text-text sm:gap-3">
                    <RoundIcon size="sm" icon={icon} tone={tone} />
                    {label}
                  </span>
                </th>
                {COLUMNS.map(({ key, label: column }) => {
                  const value = countOf(module, key);
                  return (
                    <td key={key} className={CELL}>
                      {source?.isPending ? <Skeleton className="mx-auto h-5 w-6" /> : (
                        <Link
                          to={buildModuleRoute(module, key, undefined, ctx)}
                          viewTransition
                          aria-label={`${label}, ${column.toLowerCase()}: ${source?.isError ? 'not loaded' : value}`}
                          className={cn(
                            'mx-auto flex h-11 min-w-9 max-w-16 items-center justify-center rounded-lg text-base font-display font-semibold tabular-nums outline-none transition-colors duration-150 ease-out active:bg-surface-hover pointer-fine:hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40',
                            value === 0 ? 'text-text-light' : key === 'delayed' ? 'text-alert dark:text-danger' : 'text-text',
                          )}
                        >
                          {value === 0 ? '–' : value.toLocaleString()}
                        </Link>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      {failed.length > 0 && <InlineError message="Some of these numbers did not load." onRetry={failed[0] && sources[failed[0].module]?.onRetry} />}
      {!isTeam && <p className="px-1 t-meta text-text-muted">Only you can see your to-dos.</p>}
    </section>
  );
};
