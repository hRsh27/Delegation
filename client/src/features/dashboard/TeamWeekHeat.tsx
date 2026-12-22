import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { cn } from '@/lib/utils';
import { useAuth } from '../../context/AuthContext';
import type { ExplorerRow, ExplorerView, MatrixParams, MatrixPeriod } from '../../api/scores';
import { InlineError, PANEL_CLASS, PeriodStepper, Skeleton } from '../../components';
import { shiftDay } from '../admin/analytics/analyticsDisplay';
import { BiDetailDialog, type BiDetail } from '../admin/analytics/bi/BiDetailDialog';
import { HeatGrid } from '../admin/analytics/bi/HeatGrid';
import { useBiMatrix } from '../admin/analytics/bi/useBiMatrix';
import { asTrailItem, serializeTrail } from '../scores/scoresDisplay';
import { canUseScoreExplorer, teamScoreView } from '../scores/teamScoreView';
import { capWindowAtToday, windowLabel } from '../scores/useScoreWindow';
import { DashCardHeader, DashCardLink } from './DashCardHeader';
import { PeriodTabControl } from './PeriodTabControl';
import { windowFor } from './scorePeriods';
import { usePeriodWindow, type PeriodWindow } from './usePeriodWindow';

/** Cap for the department view only; a head's own department always shows every person. */
const MAX_DEPARTMENT_ROWS = 10;

type HeatPeriod = 'week' | 'month';
const HEAT_PERIODS: readonly HeatPeriod[] = ['week', 'month'];
const HEAT_LABEL: Record<HeatPeriod, string> = { week: 'Week', month: 'Month' };
const WEEK_DAYS = 7;

/** A week shows one box per day, a month one box per week, so both fit a phone. */
const BOX: Record<HeatPeriod, { period: MatrixPeriod; scoreName: string }> = {
  week: { period: 'day', scoreName: 'daily' },
  month: { period: 'week', scoreName: 'weekly' },
};

const lastSevenDays = (offset: number, today: string): PeriodWindow => {
  const to = shiftDay(today, offset * WEEK_DAYS);
  const from = shiftDay(to, 1 - WEEK_DAYS);
  return { from, to, label: offset === 0 ? 'Last 7 days' : windowLabel(from, to) };
};

const monthSoFar = (offset: number, today: string): PeriodWindow => {
  const month = windowFor('month', offset, today);
  return { ...capWindowAtToday(month.from, month.to, today), label: month.label };
};

const HEAT_WINDOW: Record<HeatPeriod, (offset: number, today: string) => PeriodWindow> = { week: lastSevenDays, month: monthSoFar };
const heatWindow = (period: HeatPeriod, offset: number, today: string) => HEAT_WINDOW[period](offset, today);

const HeatSkeleton = () => (
  <div className="flex flex-col gap-1.5 rounded-xl border border-border/60 p-2" role="status" aria-label="Loading the team week">
    {[0, 1, 2, 3].map((r) => (
      <div key={r} className="flex items-center gap-1">
        <Skeleton className="h-8 w-28 shrink-0 rounded-md sm:h-9 sm:w-44" />
        {Array.from({ length: 7 }, (_, c) => <Skeleton key={c} className="h-8 min-w-6 flex-1 rounded-md sm:h-9" />)}
      </div>
    ))}
  </div>
);

export const TeamWeekHeat = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const allowed = canUseScoreExplorer(user?.role);
  const view = teamScoreView(user?.role);
  const { scope, setScope, win: { from, to, label }, stepper } = usePeriodWindow<HeatPeriod>('week', heatWindow);
  const box = BOX[scope];
  const params = useMemo<MatrixParams | null>(
    () => (allowed ? { from, to, view: view === 'person' ? 'person' : 'department', period: box.period, rank: { module: 'all', measure: 'score', order: 'asc' } } : null),
    [allowed, from, to, view, box.period],
  );
  const query = useBiMatrix(params);
  const [detail, setDetail] = useState<BiDetail | null>(null);

  if (!allowed) return null;

  const matrix = query.data;
  const scoredRows = matrix ? matrix.rows.filter((r) => r.whole.totalDue > 0).length : 0;
  const maxRows = view === 'person' ? undefined : MAX_DEPARTMENT_ROWS;
  const hiddenRows = maxRows === undefined ? 0 : Math.max(0, scoredRows - maxRows);
  const subject = view === 'person' ? 'people' : 'departments';
  const noun = view === 'person' ? 'person' : 'department';
  const hiddenLabel = `${hiddenRows} more ${hiddenRows === 1 ? noun : subject}`;
  const scoresHref = `/admin/scores?${new URLSearchParams({ view, from, to }).toString()}`;
  const dialogWin = { from, to, label: windowLabel(from, to) };

  const drill = (row: Pick<ExplorerRow, 'id' | 'name' | 'kind'>, nextView: ExplorerView) => {
    const item = asTrailItem(row);
    const trail = item ? serializeTrail([item]) : null;
    void navigate(`/admin/scores?${new URLSearchParams({ view: nextView, from, to, ...(trail ? { trail } : {}) }).toString()}`, { viewTransition: true });
  };

  return (
    <section aria-labelledby="team-week-heading" className={`${PANEL_CLASS} flex h-full flex-col overflow-hidden`}>
      <DashCardHeader
        id="team-week-heading"
        title="How the team did"
        subtitle={`Each ${noun}'s ${box.scoreName} score, weakest first. Tap a name or box to see why.`}
        action={<DashCardLink to={scoresHref} label={`All scores, ${label}`}>All scores</DashCardLink>}
      />

      <div className="flex flex-col gap-2 px-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 sm:px-5">
        <PeriodTabControl value={scope} options={HEAT_PERIODS} labels={HEAT_LABEL} onChange={setScope} className="sm:w-auto" fill />
        <PeriodStepper {...stepper} />
      </div>

      <div className={cn('flex flex-col gap-2 p-2 sm:p-5 sm:pt-3 transition-opacity duration-200 ease-out', query.updating && 'opacity-60')} aria-busy={query.updating}>
        {query.isError && !matrix ? (
          <InlineError message="Couldn't load the team scores." onRetry={() => void query.refetch()} />
        ) : !matrix ? (
          <HeatSkeleton />
        ) : scoredRows === 0 ? (
          <p className="rounded-xl border border-border px-4 py-8 text-center t-card font-medium text-text-muted">Nothing was due for your {subject} in this period, so there is nothing to score.</p>
        ) : (
          <>
          <HeatGrid
            matrix={matrix}
            module="all"
            measure="score"
            lowestFirst
            totalLabel={view === 'person' ? 'Your department' : 'Everyone'}
            showTotal={view !== 'person'}
            maxRows={maxRows}
            rounded
            nameLabel={view === 'person' ? 'Person' : 'Department'}
            nameShort={view === 'person' ? 'Name' : 'Dept'}
            overallLabel={HEAT_LABEL[scope]}
            onOpen={(row, bucketIndex) => setDetail({ row, bucketIndex })}
          />
          {hiddenRows > 0 && (
            <DashCardLink to={scoresHref} label={`See all ${scoredRows} ${subject}`}><span className="sm:hidden">+{hiddenLabel}</span><span className="max-sm:hidden">And {hiddenLabel}</span></DashCardLink>
          )}
          </>
        )}
      </div>

      <BiDetailDialog detail={detail} win={dialogWin} matrixParams={params} allowZoom={false} onClose={() => setDetail(null)} onDrill={drill} onZoom={() => undefined} />
    </section>
  );
};
