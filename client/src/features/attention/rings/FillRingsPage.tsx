import { useEffect, useState } from 'react';
import { AlertTriangle, CircleDashed, Search, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AppliedFilters, Combobox, EmptyState, ExportMenu, IconChip, InlineError, Input, NoticeBanner, PeriodStepper, Skeleton, SlidingTabs, type AppliedFilter } from '../../../components';
import { ApiError } from '../../../api/http';
import { useAuth } from '../../../context/AuthContext';
import { exportTitle, type TableRows } from '../../../lib/exportTable';
import { useSlideFrom } from '../../../lib/useSlideFrom';
import { useUrlFilters } from '../../../lib/useUrlFilters';
import { useKeptOnBack } from '../../../lib/useKeptOnBack';
import { FillFigures, type FillFigure } from '../../checklist/instance/FillFigures';
import { useOrgToday } from '../../checklist/useOrgToday';
import { useDepartmentsQuery, useStoresQuery } from '../../tickets/hook';
import { FilterPanel, FilterSection } from '../FilterPanel';
import { PersonAttentionSheet } from '../PersonAttentionSheet';
import { useFillRings } from '../useAttention';
import { RING_GRID, RingGrid } from './RingGrid';
import { ARC_ORDER, CADENCE_LABEL, RING_TABS, STATUS_LOOK, cadencesOf, countByStatus, dueOf, ringPeriod, ringRows, statusOf, stepRingDay, type RingFilter, type RingTab } from './ringView';

// `on` is any day in the period on screen; without it the rings show today.
const URL_DEFAULTS = { ring: 'ALL', on: '', dept: '', store: '', state: 'all', q: '' };
const FILTERS: readonly RingFilter[] = ['all', 'filled', 'pending', 'missed'];
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TAB_OPTIONS = RING_TABS.map((value) => ({ value, label: value === 'ALL' ? 'All' : CADENCE_LABEL[value] }));

/** Everyone's checklists as rings: all four at once, or one tab for each of daily, weekly, monthly and quarterly. */
export const FillRingsPage = () => {
  const { user } = useAuth();
  const orgWide = user?.role === 'ADMIN' || user?.role === 'PC' || user?.role === 'OWNER';
  const today = useOrgToday();
  const [f, patch] = useUrlFilters(URL_DEFAULTS);
  const tab: RingTab = RING_TABS.find((t) => t === f.ring) ?? 'ALL';
  const filter = FILTERS.find((x) => x === f.state) ?? 'all';
  const picked = DAY.test(f.on) && f.on < today ? f.on : '';
  const on = picked || today;
  const period = ringPeriod(tab, on, today);
  const slideFrom = useSlideFrom(RING_TABS.indexOf(tab));
  const [openPerson, setOpenPerson] = useKeptOnBack<string | null>('open-person', null);

  const [query, setQuery] = useState(f.q);
  useEffect(() => {
    const next = query.trim();
    if (next === f.q) return;
    const timer = setTimeout(() => patch({ q: next }), 250);
    return () => clearTimeout(timer);
  }, [query, f.q, patch]);

  const rings = useFillRings(picked, f.dept, f.store);
  const departments = useDepartmentsQuery(orgWide);
  const stores = useStoresQuery(orgWide);
  const data = rings.data;
  const rows = ringRows(data?.people ?? [], tab, query);
  const counts = countByStatus(rows);
  const shown = filter === 'all' ? rows : rows.filter((r) => r.status === filter);

  const kind = tab === 'ALL' ? 'checklist' : `${CADENCE_LABEL[tab].toLowerCase()} checklist`;
  const figures: FillFigure<RingFilter>[] = [
    { key: 'all', kind: 'total', look: { icon: Users, tone: 'gold' }, label: 'People', help: `People with a ${kind} due`, count: counts.all },
    { key: 'filled', kind: 'completed', label: 'Filled', help: `People who filled every ${kind}`, count: counts.filled },
    { key: 'pending', kind: 'pending', label: 'Pending', help: `People with a ${kind} still to fill, and none missed`, count: counts.pending },
    { key: 'missed', kind: 'late', label: 'Missed', help: `People who missed a ${kind}`, count: counts.missed },
  ];

  const departmentName = departments.data?.find((d) => d.id === f.dept)?.name;
  const storeName = stores.data?.find((s) => s.id === f.store)?.name;
  const applied: AppliedFilter[] = [];
  if (f.dept) applied.push({ key: 'dept', label: departmentName ?? 'One department', onRemove: () => patch({ dept: '' }) });
  if (f.store) applied.push({ key: 'store', label: storeName ?? 'One store', onRemove: () => patch({ store: '' }) });
  const clearWhere = () => patch({ dept: '', store: '' });

  const cadences = cadencesOf(tab);
  const exportRows = (): TableRows => [
    ['Person', 'Department', 'Store', ...cadences.flatMap((c) => [`${CADENCE_LABEL[c]} status`, `${CADENCE_LABEL[c]} filled`, `${CADENCE_LABEL[c]} due`]), 'Not filled'],
    ...shown.map(({ person }) => [
      person.name,
      person.departmentName ?? '',
      person.storeName ?? '',
      ...cadences.flatMap((c) => [STATUS_LOOK[statusOf(person.rings[c])].label, person.rings[c].filled, dueOf(person.rings[c])]),
      cadences.flatMap((c) => person.rings[c].waiting.map((w) => w.name)).join(', '),
    ]),
  ];

  const list = () => {
    if (rings.error instanceof ApiError && rings.error.status === 403) {
      return <NoticeBanner tone="neutral" icon={AlertTriangle}>The rings are for department heads, PC and Admin.</NoticeBanner>;
    }
    if (rings.isError && !data) return <InlineError message="Couldn't load the rings." onRetry={() => void rings.refetch()} />;
    if (!data) {
      return (
        <div className={RING_GRID} role="status" aria-label="Loading">
          {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className={cn('rounded-2xl', tab === 'ALL' ? 'h-44' : 'h-28')} />)}
        </div>
      );
    }
    if (rows.length === 0) {
      return query
        ? <EmptyState size="compact" icon={CircleDashed} title="Nobody matches" description="Try another name." />
        : <EmptyState size="compact" icon={CircleDashed} title={`No ${kind}s due`} description={`Pick another ${period.word}, department or store.`} />;
    }
    if (shown.length === 0) {
      return <EmptyState size="compact" icon={CircleDashed} title="Nobody here" description="Try another filter." action={{ label: 'Show everyone', onClick: () => patch({ state: 'all' }) }} />;
    }
    return <RingGrid rows={shown} tab={tab} listKey={[picked, filter, query, f.dept, f.store].join('|')} onOpen={setOpenPerson} />;
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <section aria-label="Filters" className="flex flex-col gap-3">
        <SlidingTabs label="Checklists" value={tab} options={TAB_OPTIONS} onChange={(ring) => patch({ ring })} size="sm" fill="phone" className="sm:w-fit" />
        <div className="flex flex-wrap items-center gap-2">
          <PeriodStepper
            compact
            className="w-full sm:w-auto"
            label={period.label}
            onPrev={() => patch({ on: stepRingDay(tab, on, -1, today) })}
            onNext={() => patch({ on: stepRingDay(tab, on, 1, today) })}
            nextDisabled={period.isCurrent}
            prevLabel={`Previous ${period.word}`}
            nextLabel={`Next ${period.word}`}
            todayLabel={picked ? 'Today' : undefined}
            onToday={picked ? () => patch({ on: '' }) : undefined}
          />
          <div className="flex w-full items-center gap-2 sm:w-auto sm:min-w-fit sm:flex-1 sm:justify-end">
            <div className="min-w-0 flex-1 sm:min-w-44 2xl:w-52 2xl:flex-none">
              <Input id="rings-search" icon={Search} placeholder="Search a name" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" aria-label="Search people" className="h-11" />
            </div>
            {orgWide && (
              <FilterPanel label="Filters" count={applied.length} onReset={clearWhere}>
                <FilterSection title="Department">
                  <Combobox
                    id="rings-department"
                    label="Department"
                    value={f.dept}
                    onChange={(dept) => patch({ dept })}
                    isLoading={departments.isPending}
                    placeholder="All departments"
                    emptyOptionLabel="All departments"
                    options={(departments.data ?? []).map((d) => ({ value: d.id, label: d.name }))}
                  />
                </FilterSection>
                <FilterSection title="Store">
                  <Combobox
                    id="rings-store"
                    label="Store"
                    value={f.store}
                    onChange={(store) => patch({ store })}
                    isLoading={stores.isPending}
                    placeholder="All stores"
                    emptyOptionLabel="All stores"
                    options={(stores.data ?? []).map((s) => ({ value: s.id, label: s.name }))}
                  />
                </FilterSection>
              </FilterPanel>
            )}
            <ExportMenu
              disabled={!shown.length}
              aria-label="Export the rings"
              filename="fill-rings"
              sheetName="Rings"
              title={exportTitle({
                what: tab === 'ALL' ? 'Checklist fill, all rings' : `Checklist fill, ${CADENCE_LABEL[tab].toLowerCase()}`,
                from: data?.windows[tab === 'ALL' ? 'DAILY' : tab].from,
                to: data?.windows[tab === 'ALL' ? 'DAILY' : tab].to,
                period: period.label,
                filters: { Department: departmentName, Store: storeName, Search: query.trim() || null },
              })}
              getRows={exportRows}
              className="h-11 shrink-0 rounded-xl"
            />
          </div>
        </div>
        <AppliedFilters items={applied} onClearAll={clearWhere} />
      </section>

      <FillFigures label="Ring summary" figures={figures} isLoading={rings.isPending} active={filter === 'all' ? null : filter} onToggle={(key) => patch({ state: key === filter ? 'all' : key })} />

      <section aria-label="People" aria-busy={rings.isPlaceholderData} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1" aria-label="What the ring colours mean" role="group">
          {ARC_ORDER.map((status) => <IconChip key={status} icon={STATUS_LOOK[status].icon} tone={STATUS_LOOK[status].tone} label={STATUS_LOOK[status].label} />)}
        </div>
        <div key={tab} style={slideFrom} className="tab-slide">{list()}</div>
      </section>

      <PersonAttentionSheet userId={openPerson} onClose={() => setOpenPerson(null)} />
    </div>
  );
};
