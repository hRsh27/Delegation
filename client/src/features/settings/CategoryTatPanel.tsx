import { useMemo, useState, type ReactNode } from 'react';
import { Check, CheckCheck, ChartNoAxesColumn, Hourglass, Ticket, Timer } from 'lucide-react';
import { Button, EmptyState, InlineError, Skeleton, StatTiles, useConfirm, ExportMenu, COMPACT_GRID, type StatTileItem } from '../../components';
import { cn } from '@/lib/utils';
import { PeriodTabControl } from '../dashboard/PeriodTabControl';
import { exportTitle } from '../../lib/exportTable';
import type { CategoryTatRow, TatSummary, TatWindowDays } from '../../api/categories';
import { hoursText } from './categoryChoices';
import { useCategoryTatQuery, useUpdateCategoryMutation } from './hook';
import { SLA_BAR, SLA_TEXT, TAT_EXPORT_HEADER, formatMinutes, slaTone, tatExportRow } from './tatFormat';

const WINDOW_OPTIONS = ['30', '90', '180', '365', '0'] as const;
type WindowKey = (typeof WINDOW_OPTIONS)[number];

const WINDOW_LABELS: Record<WindowKey, string> = { '30': '30 days', '90': '90 days', '180': '6 months', '365': '1 year', '0': 'All time' };
const WINDOW_SHORT: Record<WindowKey, string> = { '30': '30d', '90': '90d', '180': '6 mo', '365': '1 yr', '0': 'All' };

interface MetricProps {
  label: string;
  summary?: TatSummary;
  avgOnly?: number | null;
}

const Metric = ({ label, summary, avgOnly }: MetricProps) => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <span className="truncate t-meta font-display font-medium text-text-muted">{label}</span>
    <span className="t-card font-display font-bold tabular-nums text-text">{formatMinutes(summary ? summary.median : (avgOnly ?? null))}</span>
    <span className="t-meta tabular-nums text-text-muted max-sm:hidden">{summary ? `Slowest 1 in 10: ${formatMinutes(summary.p90)}` : 'Average'}</span>
  </div>
);

interface TatRowCardProps {
  row: CategoryTatRow;
  applying: boolean;
  onApply: (row: CategoryTatRow) => void;
}

const dueLabel = ({ categoryId, configuredTatHours: hours }: CategoryTatRow): string => {
  if (categoryId === null) return 'No due time';
  return hours === null ? 'Default due time' : `Due in ${hoursText(hours)}`;
};

const TatRowCard = ({ row, applying, onApply }: TatRowCardProps) => {
  const tone = slaTone(row.slaMetPct);
  const suggested = row.suggestedTatHours;
  const advice = row.categoryId !== null && suggested !== null;
  // A phone keeps a category nobody used to its name.
  const unused = row.total === 0 && 'max-sm:hidden';
  const differs = suggested !== row.configuredTatHours;

  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-surface p-3 sm:p-4">
      <header className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="line-clamp-2 break-words t-card font-display font-bold leading-snug text-text" title={row.name}>{row.name}</h3>
          <p className="line-clamp-2 t-meta font-display text-text-muted">
            {row.departmentName ?? 'No department'}
            <span className="sm:hidden"> · {unused ? 'No tickets' : dueLabel(row)}</span>
          </p>
        </div>
        <div className={cn('flex shrink-0 flex-col items-end', unused)}>
          <span className={`t-stat font-display font-bold tabular-nums ${SLA_TEXT[tone]}`}>{row.slaMetPct === null ? '–' : `${row.slaMetPct}%`}</span>
          <span className="t-meta text-text-muted">on time</span>
        </div>
      </header>

      <div className={cn('h-1.5 overflow-hidden rounded-full bg-surface-hover', unused)} role="img" aria-label={row.slaMetPct === null ? 'No on-time data yet' : `${row.slaMetPct} percent finished on time`}>
        <div className={`h-full rounded-full origin-left transition-transform duration-200 ease-out ${SLA_BAR[tone]}`} style={{ transform: `scaleX(${(row.slaMetPct ?? 0) / 100})` }} />
      </div>

      <div className={cn('grid grid-cols-4 gap-2 sm:grid-cols-2 sm:gap-3', unused)}>
        <Metric label="First reply" summary={row.response} />
        <Metric label="Finished" summary={row.completion} />
        <Metric label="Closed" summary={row.closure} />
        <Metric label="On hold" avgOnly={row.onHoldAvg} />
      </div>

      <footer className={cn('mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border pt-3', !advice && 'max-sm:hidden')}>
        <p className="t-meta tabular-nums text-text-muted max-sm:hidden">
          {row.total} {row.total === 1 ? 'ticket' : 'tickets'}, {row.closed} closed, {row.rejected} declined, {row.open} open
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="t-label max-sm:hidden">{dueLabel(row)}</span>
          {advice && differs && (
            <Button variant="outline" size="sm" className="min-h-9 pointer-coarse:min-h-11 font-display font-semibold" isLoading={applying} onClick={() => onApply(row)}>
              Set due time to {hoursText(suggested)}
            </Button>
          )}
          {advice && !differs && (
            <span className="inline-flex items-center gap-1 t-meta font-display font-semibold text-vivid-green-text">
              <Check className="size-4" aria-hidden />
              Fits the data
            </span>
          )}
        </div>
      </footer>
    </article>
  );
};

const totalTiles = ({ total, closed, slaMetPct, completion }: CategoryTatRow): StatTileItem[] => [
  { key: 'total', label: 'Tickets', icon: Ticket, tone: 'primary', value: total },
  { key: 'closed', label: 'Closed', icon: CheckCheck, tone: 'success', value: closed },
  { key: 'on-time', label: 'Finished on time', short: 'On time', icon: Timer, tone: 'sky', value: slaMetPct === null ? null : `${slaMetPct}%`, alert: slaTone(slaMetPct) === 'low' },
  { key: 'typical', label: 'Typical time to finish', short: 'Typical', icon: Hourglass, tone: 'gold', value: formatMinutes(completion.median) },
];

const PanelSkeleton = () => (
  <div className="flex flex-col gap-3" aria-hidden>
    <div className="grid grid-cols-4 gap-1.5 lg:gap-3">
      {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl lg:h-17" />)}
    </div>
    <div className={COMPACT_GRID}>
      {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-52 rounded-xl" />)}
    </div>
  </div>
);

export const CategoryTatPanel = ({ tabs }: { tabs: ReactNode }) => {
  const confirm = useConfirm();
  const [windowKey, setWindowKey] = useState<WindowKey>('90');
  const days = Number(windowKey) as TatWindowDays;
  const { data, isPending, isError, refetch } = useCategoryTatQuery(days, true);
  const updateMut = useUpdateCategoryMutation();

  const rows = data?.rows ?? [];
  const total = data?.total;

  const exportRows = useMemo(() => {
    if (!data) return [];
    return [TAT_EXPORT_HEADER, ...data.rows.map(tatExportRow), tatExportRow(data.total)];
  }, [data]);

  const apply = async (row: CategoryTatRow) => {
    if (row.categoryId === null || row.suggestedTatHours === null) return;
    const ok = await confirm({
      title: `Set ${row.name} to ${hoursText(row.suggestedTatHours)}?`,
      description: 'New tickets in this category get this due time. Tickets already filed keep theirs.',
      confirmLabel: 'Set due time',
    });
    if (ok) updateMut.mutate({ id: row.categoryId, payload: { tatHours: row.suggestedTatHours } });
  };

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {tabs}
        <PeriodTabControl value={windowKey} options={WINDOW_OPTIONS} labels={WINDOW_LABELS} shortLabels={WINDOW_SHORT} onChange={setWindowKey} fill="phone" className="max-sm:min-w-0 max-sm:flex-1" />
        <ExportMenu
          className="sm:ml-auto"
          filename="ticket-category-tat"
          sheetName="Category TAT"
          title={exportTitle({ what: 'Ticket category TAT', period: WINDOW_LABELS[windowKey] })}
          getRows={() => exportRows}
          disabled={!data || rows.length === 0}
        />
      </div>

      {isPending && <PanelSkeleton />}

      {isError && <InlineError message="We couldn't load the category times. Check your connection and try again." onRetry={() => { void refetch(); }} />}

      {data && rows.length === 0 && (
        <EmptyState icon={ChartNoAxesColumn} title="No tickets in this period" description="Pick a longer period to see how each category is doing." />
      )}

      {data && total && rows.length > 0 && (
        <>
          <StatTiles label="All categories together" items={totalTiles(total)} />

          <div className={COMPACT_GRID}>
            {rows.map((row) => (
              <TatRowCard
                key={row.categoryId ?? 'none'}
                row={row}
                applying={updateMut.isPending && updateMut.variables?.id === row.categoryId}
                onApply={(picked) => { void apply(picked); }}
              />
            ))}
          </div>

          <p className="t-meta text-text-muted">
            Typical time is the middle value, so one very slow ticket does not skew it. A suggested due time covers 8 in 10 finished tickets and needs at least 5 of them.
          </p>
        </>
      )}
    </div>
  );
};
