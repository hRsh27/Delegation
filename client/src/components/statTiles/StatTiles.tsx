import { memo } from 'react';
import { Link } from 'react-router';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CountUp } from '../countUp';
import { Skeleton } from '../skeleton';
import { STAT_FIGURE } from '../statSurface';
import { useStatCountFormat } from '../../lib/statCount';
import { CARD_CLASS } from '@/components/card';

export type StatTileTone = 'primary' | 'success' | 'sky' | 'gold' | 'verify' | 'danger' | 'quiet';

export interface StatTileItem {
  key: string;
  label: string;
  /** Label for tiles too narrow for the full one. */
  short?: string;
  icon: LucideIcon;
  tone: StatTileTone;
  /** A number counts up; a word such as "On" shows as it is; null reads as a dash. */
  value: number | string | null;
  /** The one thing worth knowing beside the figure, shown when there is room. */
  note?: string;
  /** What the figure counts, shown on hover. */
  help?: string;
  /** Turns the figure red. */
  alert?: boolean;
  /** A tile links somewhere, runs an action, or with neither is only read. */
  to?: string;
  onSelect?: () => void;
  /** Set when the tile works as a filter. */
  pressed?: boolean;
}

interface StatTilesProps {
  items: readonly StatTileItem[];
  label: string;
  isLoading?: boolean;
  className?: string;
}

const TONE_ICON: Readonly<Record<StatTileTone, string>> = {
  primary: 'text-primary-600 dark:text-primary-300',
  success: 'text-success-strong dark:text-success',
  sky: 'text-vivid-sky-text',
  gold: 'text-gold-deep dark:text-gold',
  verify: 'text-status-verify',
  danger: 'text-danger',
  quiet: 'text-text-light',
};

const COLS: Readonly<Record<number, string>> = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4', 5: 'grid-cols-5' };

// Phones centre the figure over a short label; from sm up both sit on the left, the label with its icon.
const TILE = 'relative flex min-w-0 flex-col items-center gap-1 px-1 py-2.5 text-center sm:items-start sm:px-4 sm:py-3 sm:text-left';

const TILE_ACTION = 'cursor-pointer outline-none transition-colors duration-150 ease-out hover:bg-surface-hover/60 active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/50';

const TILE_PRESSED = 'bg-primary-500/[0.07] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary-600 dark:bg-primary-500/15 dark:after:bg-primary-300';

const StatTile = memo(({ item, isLoading }: { item: StatTileItem; isLoading: boolean }) => {
  const { label, short = label, icon: Icon, value, note, help, alert, to, onSelect, pressed } = item;
  const formatCount = useStatCountFormat();
  const pressable = !!to || !!onSelect;
  const shell = {
    'aria-label': isLoading || value === null ? label : `${label}, ${value}`,
    title: help,
    className: cn(TILE, pressable && TILE_ACTION, pressed && TILE_PRESSED),
  };
  const body = (
    <>
      <span className="order-2 flex min-w-0 max-w-full items-center gap-1.5 t-meta font-display font-medium text-text-secondary sm:order-1">
        <Icon className={cn('size-4 max-lg:hidden', TONE_ICON[item.tone])} aria-hidden="true" />
        <span className="min-w-0 truncate lg:hidden">{short}</span>
        <span className="min-w-0 truncate max-lg:hidden">{label}</span>
      </span>
      {isLoading ? (
        <Skeleton className="order-1 h-6 w-12 sm:order-2" />
      ) : (
        <span className="order-1 flex min-w-0 max-w-full items-baseline gap-2 sm:order-2">
          <span className={cn('t-stat', STAT_FIGURE, alert ? 'text-danger' : 'text-text')}>
            {typeof value === 'number' ? <CountUp value={value} format={formatCount} /> : (value ?? '-')}
          </span>
          {note && <span className="hidden min-w-0 truncate t-meta text-text-muted @6xl:block">{note}</span>}
        </span>
      )}
    </>
  );
  if (to) return <Link to={to} replace {...shell}>{body}</Link>;
  return onSelect
    ? <button type="button" onClick={onSelect} aria-pressed={pressed} {...shell}>{body}</button>
    : <div role="group" {...shell}>{body}</div>;
});
StatTile.displayName = 'StatTile';

/** The row of figures at the top of a page: one card split by hairlines, at every width. */
export const StatTiles = ({ items, label, isLoading = false, className }: StatTilesProps) => (
  <div role="group" aria-label={label} className={cn('@container w-full', className)}>
    <div className={cn(CARD_CLASS, 'grid divide-x divide-border/60 overflow-hidden', COLS[items.length])}>
      {items.map((item) => <StatTile key={item.key} item={item} isLoading={isLoading} />)}
    </div>
  </div>
);
