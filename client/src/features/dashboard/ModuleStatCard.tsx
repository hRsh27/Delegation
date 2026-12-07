import { memo } from 'react';
import { cn } from '@/lib/utils';
import { useStatCountFormat } from '../../lib/statCount';
import { Skeleton } from '../../components/skeleton';
import { STAT_FIGURE } from '../../components/statSurface';
import { ApprovalPills } from './ApprovalPills';
import { StatLink } from './StatLink';
import { useNewItems } from './newGiven';
import { NewChip } from './NewChip';
import { TONE } from './boardLook';
import type { RowTone } from './work/statsRegistry';
import type { BoardColumn, BoardRow } from './boardTypes';

// On phones each row becomes one cell of a figure strip: label on top, count under it.
const ROW_BASE = 'relative z-10 -mx-1 flex min-h-10 min-w-0 items-center justify-between gap-2 rounded-md px-1 t-meta outline-none transition-colors duration-150 hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/50 pointer-fine:min-h-7 max-sm:mx-0 max-sm:min-h-11 max-sm:flex-col max-sm:items-start max-sm:justify-center max-sm:gap-0.5 max-sm:rounded-none max-sm:px-2 max-sm:first:pl-0 max-sm:last:pr-0';

// Phones use a short word where the full one would crowd the four-across figure strip.
const PHONE_LABEL: Partial<Record<string, string>> = { completed: 'Done' };

const COUNT_BY_TONE: Record<RowTone, string> = {
  neutral: 'text-text',
  danger: 'text-danger',
  success: 'text-success',
};

// Zero counts are dimmed so the active numbers stand out.
const countClass = (row: BoardRow) => (row.missing || row.value === 0 ? 'text-text-light' : COUNT_BY_TONE[row.tone]);

const RowCount = ({ row }: { row: BoardRow }) =>
  row.loading
    ? <Skeleton className="h-3.5 w-5 shrink-0" />
    : <span className={cn('shrink-0 font-bold tabular-nums max-sm:t-stat max-sm:leading-none', countClass(row))}>{row.missing ? '-' : row.value}</span>;

interface ModuleStatCardProps {
  column: BoardColumn;
  className?: string;
}

const ModuleStatCardComponent = ({ column, className }: ModuleStatCardProps) => {
  const formatCount = useStatCountFormat();
  const Icon = column.icon;
  const tone = TONE[column.tone];
  const newItems = useNewItems(column.key);
  const fresh = newItems.length;
  const isApprovals = !!column.pills && column.pills.length > 0;

  return (
    // Each module is its own rounded card, so the grid needs no hairline dividers.
    <div
      className={cn(
        'relative flex min-w-0 flex-col justify-start gap-1.5 overflow-hidden rounded-2xl bg-surface p-4 text-left ring-1 ring-inset ring-border/60 transition-[box-shadow,ring-color] duration-150 ease-out hover:ring-primary-500/40 active:scale-[0.985] max-sm:gap-2 sm:min-h-44 2xl:p-5',
        // Approvals on a phone: title and total on the left, its figures beside them, chips underneath.
        // On a PC the approvals card leads the row, since it is the one that needs action.
        isApprovals && 'lg:order-first',
        isApprovals && 'min-[360px]:max-sm:grid min-[360px]:max-sm:grid-cols-[auto_minmax(0,1fr)] min-[360px]:max-sm:items-center min-[360px]:max-sm:gap-x-4 min-[360px]:max-sm:gap-y-3',
        className,
      )}
    >
      <StatLink
        to={column.href}
        aria-label={`${column.label}: ${column.failed ? 'could not load' : column.loading ? 'loading' : column.total}. ${column.totalLabel}${fresh ? `. ${fresh} new for you` : ''}`}
        className="absolute inset-0 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/50"
      />

      <span className="pointer-events-none flex min-w-0 flex-col gap-1.5 max-sm:gap-1">
        <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
          <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-md text-white max-sm:hidden', tone.tile)} aria-hidden="true">
            <Icon size={12} strokeWidth={2.75} />
          </span>
          <span className="min-w-0 truncate t-meta font-display font-semibold text-text-secondary max-sm:t-section max-sm:font-bold max-sm:text-text">{column.label}</span>
        </span>

        {/* The headline number sits right under the title so it is read first. */}
        <span className="flex min-w-0 max-w-full items-start justify-between gap-2">
          <span className="flex min-w-0 flex-col gap-0.5">
            {column.loading
              ? <Skeleton className="h-7 w-10" />
              : <span className={cn('t-figure max-sm:text-3xl sm:t-stat', STAT_FIGURE, column.total > 0 ? tone.value : 'text-text-light')}>{column.failed ? '-' : formatCount(column.total)}</span>}
            <span className="t-meta text-text-muted line-clamp-2 max-sm:hidden">{column.totalLabel}</span>
          </span>
          {fresh > 0 && <NewChip items={newItems} label={column.label} moreHref={column.href} />}
        </span>
      </span>

      <span className="flex min-w-0 flex-col gap-0.5 max-sm:grid max-sm:auto-cols-fr max-sm:grid-flow-col max-sm:gap-0 max-sm:divide-x max-sm:divide-border/60">
        {column.rows.map((row) => (
          <StatLink
            key={row.key}
            to={row.href}
            aria-label={`${column.label}, ${row.label}: ${row.loading ? 'loading' : row.missing ? 'could not load' : row.value}. Open`}
            className={ROW_BASE}
          >
            <span className="min-w-0 max-w-full truncate text-text-muted max-sm:t-card max-sm:font-medium max-sm:text-text-secondary">
              {PHONE_LABEL[row.key] ? (
                <>
                  <span className="max-sm:hidden">{row.label}</span>
                  <span className="sm:hidden">{PHONE_LABEL[row.key]}</span>
                </>
              ) : row.label}
            </span>
            <RowCount row={row} />
          </StatLink>
        ))}
      </span>

      {column.pills && column.pills.length > 0 && (
        <span className="border-t border-border/60 pt-2 max-sm:col-span-2 max-sm:border-0 max-sm:pt-0">
          <ApprovalPills parts={column.pills} missing={column.failed} stacked />
        </span>
      )}
    </div>
  );
};

export const ModuleStatCard = memo(ModuleStatCardComponent);
