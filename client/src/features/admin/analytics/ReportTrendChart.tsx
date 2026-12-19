import { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import { Area, Bar, ComposedChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { cn } from '@/lib/utils';
import { EmptyState, IconChip } from '../../../components';
import { useIsMobile } from '../../../lib/useMediaQuery';
import { formatPercent, signOf, TREND_ICON, trendBucketLabel, trendTrimNote, VERDICT_FILL, verdictOf, visibleTrendPoints } from './analyticsDisplay';

export interface TrendSeries {
  key: string;
  label: string;
  color: string;
}

export type TrendGroupBy = 'day' | 'week' | 'month' | 'year' | 'none';

const labelFor = trendBucketLabel;

const formatValue = (value: number | null | undefined, valueSuffix: string) => {
  if (value == null) return 'No data';
  if (valueSuffix === '%') return formatPercent(value);
  return `${Math.round(value * 10) / 10}${valueSuffix}`;
};

const formatDelta = (delta: number, valueSuffix: string) => {
  const rounded = Math.round(Math.abs(delta) * 10) / 10;
  if (rounded === 0) return 'No change';
  const sign = delta > 0 ? '+' : '-';
  return valueSuffix === '%' ? `${sign}${rounded} pts` : `${sign}${rounded}${valueSuffix}`;
};

type Row = Record<string, unknown>;

const numberAt = (row: Row | undefined, key: string): number | null => {
  const v = row?.[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
};

const previousValue = (points: Row[], index: number, key: string): number | null => {
  for (let i = index - 1; i >= 0; i--) {
    const v = numberAt(points[i], key);
    if (v !== null) return v;
  }
  return null;
};

interface ChartTooltipProps {
  active?: boolean;
  label?: string;
  payload?: { value: number; name: string; color: string; dataKey?: string }[];
  valueSuffix?: string;
  formatLabel: (bucket: string) => string;
  points: Row[];
  series: TrendSeries[];
}

const ChartTooltip = ({ active, payload, label, valueSuffix = '', formatLabel, points, series }: ChartTooltipProps) => {
  if (!active || !payload?.length) return null;
  const index = points.findIndex((row) => String(row.bucket) === label);
  return (
    <div className="flex min-w-48 flex-col gap-2 rounded-xl border border-border bg-surface p-3">
      <p className="t-meta font-display font-bold text-text-secondary">{label ? formatLabel(label) : ''}</p>
      {payload.map((p) => {
        const key = series.find((s) => s.label === p.name)?.key ?? p.dataKey ?? '';
        const before = index > 0 ? previousValue(points, index, key) : null;
        const delta = before !== null && typeof p.value === 'number' ? p.value - before : null;
        return (
          <div key={p.name} className="flex items-center justify-between gap-5">
            <div className="flex items-center gap-2">
              <span className="h-1 w-3.5 shrink-0 rounded-full" style={{ background: p.color }} />
              <span className="t-card font-display text-text-secondary">{p.name}</span>
            </div>
            <div className="flex items-baseline gap-2">
              {delta !== null && delta !== 0 && (
                <span className={cn('t-meta font-display font-semibold tabular-nums', valueSuffix === '%' ? (delta > 0 ? 'text-success' : 'text-danger') : 'text-text-muted')}>{formatDelta(delta, valueSuffix)}</span>
              )}
              <span className="t-card font-display font-bold text-text tabular-nums">{formatValue(p.value, valueSuffix)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const CHART_HEIGHT = 260;
const COMPACT_CHART_HEIGHT = 220;
const GOOD_LINE = 80;

export interface ReportTrendChartProps {
  data: Record<string, unknown>[];
  series: TrendSeries[];
  groupBy: TrendGroupBy;
  valueSuffix?: string;
  yDomain?: [number | 'auto' | ((value: number) => number), number | 'auto' | ((value: number) => number)];
  compact?: boolean;
  /** Name each line in a row of pills, with its period average, instead of the big latest figures. */
  legendOnly?: boolean;
  /** 'area' (default): a smooth filled line. 'bar': rounded, animated bars per period. */
  chartType?: 'area' | 'bar';
}

const DASHES = [undefined, '7 4', '2 4', '10 4 2 4'] as const;
const dashFor = (count: number, index: number) => (count > 1 ? DASHES[index % DASHES.length] : undefined);

/** A small swatch next to a series' name: a dashed line for the area chart, a filled bar for the bar chart. */
const SeriesSwatch = ({ color, chartType, count, index, width = 18 }: { color: string; chartType: 'area' | 'bar'; count: number; index: number; width?: number }) => (
  <svg width={width} height="10" className="shrink-0" aria-hidden="true">
    {chartType === 'bar'
      ? <rect x="1" y="1" width={width - 2} height="8" rx="2" fill={color} />
      : <line x1="1" y1="5" x2={width - 1} y2="5" stroke={color} strokeWidth="3" strokeLinecap="round" strokeDasharray={dashFor(count, index)} />}
  </svg>
);

interface SeriesFigure {
  series: TrendSeries;
  latest: number | null;
  delta: number | null;
  average: number | null;
}

const figureFor = (points: Row[], s: TrendSeries): SeriesFigure => {
  const values = points.map((row) => numberAt(row, s.key));
  let lastIndex = -1;
  values.forEach((v, i) => { if (v !== null) lastIndex = i; });
  const latest = lastIndex >= 0 ? values[lastIndex] : null;
  const before = lastIndex >= 0 ? previousValue(points, lastIndex, s.key) : null;
  const present = values.filter((v): v is number => v !== null);
  return {
    series: s,
    latest,
    delta: latest !== null && before !== null ? latest - before : null,
    average: present.length ? present.reduce((a, b) => a + b, 0) / present.length : null,
  };
};

export const ReportTrendChart = ({ data, series, groupBy, valueSuffix = '', yDomain, compact = false, legendOnly = false, chartType = 'area' }: ReportTrendChartProps) => {
  const isMobile = useIsMobile();
  const points = useMemo(() => visibleTrendPoints(data, series.map((s) => s.key), groupBy), [data, groupBy, series]);
  const trimNote = trendTrimNote(data.length, points.length, groupBy);
  const hasValues = useMemo(() => points.some((row) => series.some((s) => row[s.key] != null)), [points, series]);
  const isPercent = valueSuffix === '%';
  const figures = useMemo(() => series.map((s) => figureFor(points, s)), [points, series]);
  const single = series.length === 1;
  // Grouped bars for several series over a month are slivers, so bar mode shows one series at a time.
  const pickable = chartType === 'bar' && !single;
  const [pickedKey, setPickedKey] = useState(series[0]?.key);
  const picked = series.find((s) => s.key === pickedKey) ?? series[0];
  const drawn = pickable && picked ? [picked] : series;

  const formatLabel = useMemo(() => (bucket: string) => labelFor(bucket, groupBy), [groupBy]);

  const summary = useMemo(() => {
    const latest = points[points.length - 1];
    const previous = points.length > 1 ? points[points.length - 2] : undefined;
    if (!latest) return '';
    const parts = series.map((s) => {
      const now = formatValue(latest[s.key] as number | null | undefined, valueSuffix);
      const before = previous ? `, previous ${formatValue(previous[s.key] as number | null | undefined, valueSuffix)}` : '';
      return `${s.label} ${now}${before}`;
    });
    return `Trend chart for ${formatLabel(String(latest.bucket))}. ${parts.join('. ')}.`;
  }, [points, series, valueSuffix, formatLabel]);

  if (!points.length || !hasValues) {
    return (
      <EmptyState
        size="compact"
        icon={Activity}
        title="Nothing to show for this period"
        description="Pick a longer period, or wait for work to come due."
      />
    );
  }

  if (points.filter((row) => series.some((s) => row[s.key] != null)).length < 2) {
    return (
      <EmptyState
        size="compact"
        icon={Activity}
        title="Not enough data for a trend yet"
        description="A trend line needs at least two periods with figures. Try a longer period or a smaller Show by."
      />
    );
  }

  const showGoodLine = isPercent && Array.isArray(yDomain) && yDomain[1] === 100;

  return (
    <div className="flex flex-col gap-4">
      {legendOnly && (
        <div className="flex flex-wrap gap-1.5" aria-label={pickable ? 'Pick what the bars show, with the average for the period' : 'Lines on the chart, with the average for the period'}>
          {figures.map(({ series: s, average }, i) => {
            const body = (
              <>
                <SeriesSwatch color={s.color} chartType={chartType} count={series.length} index={i} />
                {s.label}
                <span className="tabular-nums text-text">{formatValue(average, valueSuffix)}</span>
              </>
            );
            if (!pickable) {
              return <span key={s.key} className="inline-flex h-7 items-center gap-1.5 rounded-md bg-surface-hover/70 px-2.5 ring-1 ring-inset ring-border t-meta font-display font-semibold text-text-secondary">{body}</span>;
            }
            const on = s.key === picked?.key;
            return (
              <button
                key={s.key}
                type="button"
                aria-pressed={on}
                onClick={() => setPickedKey(s.key)}
                className={cn(
                  'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 ring-1 ring-inset t-meta font-display font-semibold outline-none transition-[background-color,box-shadow,color] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary-500 active:scale-[0.985] pointer-coarse:h-11 motion-reduce:transition-none',
                  on ? 'bg-primary-500/10 text-text ring-primary-500/40 dark:bg-primary-500/15' : 'bg-surface text-text-muted ring-border hover:bg-surface-hover hover:text-text-secondary',
                )}
              >
                {body}
              </button>
            );
          })}
        </div>
      )}
      {!compact && !legendOnly && (
      <div className="flex flex-wrap gap-x-8 gap-y-3" aria-label="Latest figures">
        {figures.map(({ series: s, latest, delta, average }, i) => {
          const sign = signOf(delta);
          const deltaTone = isPercent ? VERDICT_FILL[verdictOf(sign)] : 'bg-text-muted';
          return (
            <div key={s.key} className="flex min-w-0 flex-col gap-1">
              <span className="flex items-center gap-2 t-meta font-display font-semibold text-text-secondary">
                <SeriesSwatch color={s.color} chartType={chartType} count={series.length} index={i} width={22} />
                <span className="truncate">{s.label}</span>
              </span>
              <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="t-stat font-display font-extrabold leading-none tabular-nums text-text">{formatValue(latest, valueSuffix)}</span>
                {delta !== null && (
                  <IconChip
                    icon={TREND_ICON[sign]}
                    tone={deltaTone}
                    label={formatDelta(delta, valueSuffix)}
                    labelClassName="tabular-nums"
                    title="Compared with the previous period"
                    soft
                  />
                )}
              </span>
              {average !== null && <span className="t-meta font-medium text-text-muted">Average {formatValue(average, valueSuffix)}</span>}
            </div>
          );
        })}
      </div>
      )}
      <div role="img" aria-label={summary}>
        <ResponsiveContainer width="100%" height={compact ? COMPACT_CHART_HEIGHT : CHART_HEIGHT}>
          <ComposedChart data={points} margin={{ top: 10, right: isMobile ? 6 : 14, left: isMobile ? 0 : 4, bottom: 0 }} barGap={4} barCategoryGap={drawn.length === 1 ? '28%' : '20%'}>
            {chartType === 'area' && (
              <defs>
                {series.map((s) => (
                  <linearGradient key={s.key} id={`trend-fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
            )}
            <XAxis
              dataKey="bucket"
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={28}
              tickMargin={8}
              tickFormatter={(bucket: unknown) => formatLabel(String(bucket))}
              tick={{ fill: 'var(--color-text-muted)', fontSize: 12, fontWeight: 600 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--color-text-muted)', fontSize: 12, fontWeight: 600 }}
              width={isMobile ? 38 : 48}
              domain={yDomain}
              tickFormatter={(v: unknown) => `${v}${valueSuffix}`}
            />
            {showGoodLine && (
              <ReferenceLine
                y={GOOD_LINE}
                stroke="var(--color-success)"
                strokeDasharray="5 5"
                strokeOpacity={0.65}
                label={isMobile ? undefined : { value: 'Good', position: 'insideTopRight', fill: 'var(--color-success)', fontSize: 12, fontWeight: 700 }}
              />
            )}
            <Tooltip
              content={<ChartTooltip valueSuffix={valueSuffix} formatLabel={formatLabel} points={points} series={series} />}
              cursor={chartType === 'bar' ? { fill: 'var(--color-surface-hover)', fillOpacity: 0.7 } : { stroke: 'var(--color-border-hover)', strokeWidth: 1 }}
              isAnimationActive={false}
            />
            {drawn.map((s, i) => (chartType === 'bar' ? (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                fill={s.color}
                fillOpacity={0.85}
                activeBar={{ fillOpacity: 1 }}
                radius={[6, 6, 0, 0]}
                maxBarSize={36}
                animationDuration={600}
                animationEasing="ease-out"
              />
            ) : (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2.25}
                strokeLinecap="round"
                strokeDasharray={dashFor(series.length, i)}
                fill={single && !compact ? `url(#trend-fill-${s.key})` : 'none'}
                dot={false}
                connectNulls
                activeDot={{ r: 5.5, fill: s.color, stroke: 'var(--color-surface)', strokeWidth: 2 }}
                animationDuration={600}
              />
            )))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {!compact && (trimNote || showGoodLine) && (
        <p className="px-1 t-meta text-text-muted">
          {showGoodLine ? 'The dashed green line marks 80%, a good score.' : ''}
          {showGoodLine && trimNote ? ' ' : ''}
          {trimNote}
        </p>
      )}

      <table className="sr-only">
        <caption>Trend data</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            {series.map((s) => (
              <th key={s.key} scope="col">{s.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {points.map((row) => (
            <tr key={String(row.bucket)}>
              <th scope="row">{formatLabel(String(row.bucket))}</th>
              {series.map((s) => (
                <td key={s.key}>{formatValue(row[s.key] as number | null | undefined, valueSuffix)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ReportTrendChart;
