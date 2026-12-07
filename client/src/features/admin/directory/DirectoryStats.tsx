import { memo, useMemo, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';
import { CountUp, PANEL_CLASS, Skeleton } from '../../../components';
import { useDepartmentsQuery, usePresenceQuery, useUsersQuery } from '../hook';
import { useStoresQuery } from '../../tickets/hook';
import { useLeaveQuery } from '../../leave/hook';
import { useOrgToday } from '../../checklist/useOrgToday';
import { buildOrgSnapshot, type OrgSnapshot, type SnapshotRow } from './orgSnapshot';

type TileKey = 'people' | 'online' | 'departments' | 'stores' | 'toPlace';
type PartTone = 'neutral' | 'live';

interface Part {
  key: string;
  label: string;
  value: number | null;
  to: string;
  tone: PartTone;
}

interface TileSchema {
  label: string;
  /** Phone label, for tiles too narrow for the full one. */
  short?: string;
  to: string;
  total: (s: OrgSnapshot) => number | null;
  parts: (s: OrgSnapshot) => Part[];
}

const href = (tab: string, filters: Record<string, string> = {}): string => `?${new URLSearchParams({ tab, ...filters }).toString()}`;

const rowParts = (rows: readonly SnapshotRow[], to: (row: SnapshotRow) => string, tone: PartTone = 'neutral'): Part[] =>
  rows.map((row) => ({ key: row.id, label: row.label, value: row.count, to: to(row), tone }));

const TILES: Record<TileKey, TileSchema> = {
  people: {
    label: 'People',
    to: href('users', { status: 'active' }),
    total: (s) => s.counts.activePeople,
    parts: (s) => [
      { key: 'active', label: 'Active', value: s.counts.activePeople, to: href('users', { status: 'active' }), tone: 'neutral' },
      { key: 'inactive', label: 'Deactivated', value: s.counts.deactivated, to: href('users', { status: 'inactive' }), tone: 'neutral' },
      { key: 'leave', label: 'On leave', value: s.onLeave, to: '/leave', tone: 'neutral' },
    ],
  },
  online: {
    label: 'Online now',
    short: 'Online',
    to: href('online'),
    total: (s) => s.online,
    parts: (s) => rowParts(s.onlineByStore, (row) => href('online', { store: row.id }), 'live'),
  },
  departments: {
    label: 'Departments',
    short: 'Depts',
    to: href('departments', { status: 'active' }),
    total: (s) => s.counts.activeDepartments,
    parts: (s) => rowParts(s.topDepartments, (row) => href('users', { dept: row.id, status: 'active' })),
  },
  stores: {
    label: 'Stores',
    to: href('stores', { status: 'active' }),
    total: (s) => s.counts.activeStores,
    parts: (s) => rowParts(s.storeHeadcounts, (row) => href('users', { store: row.id, status: 'active' })),
  },
  toPlace: {
    label: 'Needs placing',
    short: 'To place',
    to: href('users', { status: 'active' }),
    total: (s) => s.counts.unplaced,
    parts: (s) => [
      { key: 'nostore', label: 'No store', value: s.counts.noStore, to: href('users', { status: 'active', nostore: '1' }), tone: 'neutral' },
      { key: 'nodept', label: 'No department', value: s.counts.noDepartment, to: href('users', { status: 'active', nodept: '1' }), tone: 'neutral' },
    ],
  },
};

const TILE_ORDER: readonly TileKey[] = ['people', 'online', 'departments', 'stores', 'toPlace'];

const ROW_CLASS = 'relative z-10 -mx-1 flex min-h-11 min-w-0 items-center justify-between gap-2 rounded-md px-1 t-meta outline-none transition-colors duration-150 hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/50 pointer-fine:min-h-7';

const COUNT_TONE: Record<PartTone, string> = {
  neutral: 'text-text',
  live: 'text-success',
};

const PartRow = ({ part, loading }: { part: Part; loading: boolean }) => (
  <Link to={part.to} replace className={ROW_CLASS}>
    <span className="flex min-w-0 items-center gap-1.5 text-text-muted">
      {part.tone === 'live' && <span className="live-dot size-1.5 shrink-0 rounded-full bg-success" aria-hidden="true" />}
      <span className="min-w-0 truncate">{part.label}</span>
    </span>
    {loading || part.value === null
      ? <Skeleton className="h-3.5 w-5 shrink-0" />
      : <span className={cn('shrink-0 font-bold tabular-nums', part.value === 0 ? 'text-text-light' : COUNT_TONE[part.tone])}>{part.value}</span>}
  </Link>
);

interface StatTileProps {
  schema: TileSchema;
  snapshot: OrgSnapshot;
  loading: boolean;
  index: number;
}

const StatTile = memo(({ schema, snapshot, loading, index }: StatTileProps) => {
  const total = schema.total(snapshot);
  const parts = schema.parts(snapshot);
  return (
    <div
      style={{ '--stat-delay': `${index * 60}ms` } as CSSProperties}
      className={cn(PANEL_CLASS, 'stat-rise relative flex min-w-0 flex-col gap-2 p-3 transition-colors duration-150 ease-out hover:border-border-hover', 'max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:px-1 max-sm:py-2.5 max-sm:shadow-none max-sm:active:bg-surface-hover')}
    >
      <Link
        to={schema.to}
        replace
        aria-label={`${schema.label}${total === null ? '' : `, ${total}`}`}
        className="absolute inset-0 cursor-pointer rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/50"
      />
      {/* Label on top, number below on phones; side by side from sm up. */}
      <span className="pointer-events-none flex items-center justify-between gap-2 max-sm:flex-col max-sm:justify-start max-sm:gap-1">
        <span className="flex min-w-0 max-w-full items-center">
          <span className="min-w-0 truncate t-meta font-display font-semibold text-text-secondary">
            {schema.short ? (
              <>
                <span className="sm:hidden">{schema.short}</span>
                <span className="max-sm:hidden">{schema.label}</span>
              </>
            ) : schema.label}
          </span>
        </span>
        {loading ? (
          <Skeleton className="h-7 w-10" />
        ) : (
          <span className="t-stat font-display leading-none tabular-nums text-text">
            {total === null ? '-' : <CountUp value={total} fromZero />}
          </span>
        )}
      </span>
      <span className="hidden min-w-0 flex-col gap-0.5 border-t border-border/50 pt-2 sm:flex">
        {parts.length === 0 && !loading
          ? <span className="t-meta text-text-muted">Nothing yet</span>
          : parts.map((part) => <PartRow key={part.key} part={part} loading={loading} />)}
      </span>
    </div>
  );
});
StatTile.displayName = 'StatTile';

export const DirectoryStats = () => {
  const users = useUsersQuery();
  const departments = useDepartmentsQuery();
  const stores = useStoresQuery();
  const presence = usePresenceQuery();
  const leave = useLeaveQuery();
  const today = useOrgToday();

  const snapshot = useMemo(
    () => buildOrgSnapshot(users.data, departments.data, stores.data, presence.data, leave.data, today),
    [users.data, departments.data, stores.data, presence.data, leave.data, today],
  );
  const loading = users.isPending || departments.isPending || stores.isPending;

  return (
    <div
      aria-label="Overview"
      className={cn(
        'grid sm:grid-cols-3 sm:gap-3 xl:grid-cols-5',
        // Phones: one card, five equal columns.
        'max-sm:grid-cols-5 max-sm:divide-x max-sm:divide-border/60 max-sm:overflow-hidden max-sm:rounded-xl max-sm:border max-sm:border-border max-sm:bg-surface',
      )}
    >
      {TILE_ORDER.map((key, index) => (
        <StatTile key={key} schema={TILES[key]} snapshot={snapshot} loading={loading} index={index} />
      ))}
    </div>
  );
};
