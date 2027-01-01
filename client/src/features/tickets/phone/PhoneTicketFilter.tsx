import { Download, ListFilter } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Modal } from '../../../components';
import { CountBadge } from '../../../components/countBadge';
import { PRIORITY_SELECTED_CLASS } from '../../../components/priorityChip';
import { LabelDisc } from '../../../components/tagChip';
import { haptic } from '../../../lib/haptics';
import { toggleValue } from '../../../lib/toggleValue';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PhonePickRow } from '../../tasks/phone/form/PhonePickRow';
import type { TicketFilters } from '../list/TicketFilterFields';
import { SORT_LABEL, type TicketSortKey } from '../list/ticketSort';
import { PRIORITY_CONFIG, STATUS_CONFIG } from '../ticketDisplay';
import type { TicketSettingsMenuProps } from '../TicketSettingsMenu';

const PRIORITIES = [
  { value: 'LOW', level: 'low' },
  { value: 'MEDIUM', level: 'medium' },
  { value: 'HIGH', level: 'high' },
  { value: 'CRITICAL', level: 'critical' },
] as const;
const STATUSES = (['OPEN', 'IN_PROGRESS', 'ON_HOLD', 'PENDING_APPROVAL', 'CLOSED'] as const).map((value) => ({ value, label: STATUS_CONFIG[value].label }));
const SORTS = Object.entries(SORT_LABEL).map(([value, label]) => ({ value, label }));
const ROW_CLASS = 'pr-5 text-base [&>span:first-child]:text-text';

/** The filter button of the ticket list on a phone, and its sheet. */
export const PhoneTicketFilter = ({ isOpen, setIsOpen, organizer, departments, assignableUsers, tags, categories, canExport, onExport }: TicketSettingsMenuProps) => {
  const { filters, activeCount, resultTotal } = organizer;
  const close = () => setIsOpen(false);
  const patch = (next: Partial<TicketFilters>) => {
    organizer.setFilters((prev) => ({ ...prev, ...next }));
    organizer.setPage(1);
  };
  const people = (assignableUsers ?? []).map((u) => {
    const label = `${u.firstName} ${u.lastName ?? ''}`.trim();
    return { value: u.id, label, hint: u.occupation ?? undefined, lead: <PhoneAvatar name={label} size="sm" /> };
  });
  const knownCategories = (categories ?? []).filter((c) => c.isActive || c.id === filters.categoryId);
  const problems = (knownCategories.find((c) => c.id === filters.categoryId)?.subcategories ?? []).filter((s) => s.isActive || s.id === filters.subcategoryId);
  const one = (id: string) => (id ? [id] : []);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={activeCount ? `Filter and sort, ${activeCount} active` : 'Filter and sort'}
        className="relative flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-text-secondary outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40"
      >
        <ListFilter size={18} aria-hidden="true" />
        <CountBadge count={activeCount} className="pointer-events-none absolute top-0.5 right-0.5 h-4 min-w-4" />
      </button>
      <Modal
        open={isOpen}
        onClose={close}
        title="Filter and sort"
        closeButtonClassName="sr-only focus-visible:not-sr-only"
        headerClassName="border-b-0 pb-2"
        bodyClassName="gap-4 px-0 py-0"
        footerClassName="border-t-0"
        footer={(
          <div className="flex w-full gap-2">
            <Button size="lg" variant="outline" className="shrink-0 px-5 font-display" disabled={activeCount === 0} onClick={() => patch({ status: 'all', priority: [], departmentId: '', categoryId: '', subcategoryId: '', assigneeIds: [], raisedByIds: [], labelIds: [] })}>Reset</Button>
            <Button size="lg" className="min-w-0 flex-1 font-display" onClick={close}>Show {resultTotal} {resultTotal === 1 ? 'ticket' : 'tickets'}</Button>
          </div>
        )}
      >
        <div role="group" aria-label="Priority" className="flex flex-col gap-2 px-5">
          <span className="t-label" aria-hidden="true">Priority</span>
          <div className="grid grid-cols-4 gap-1.5">
            {PRIORITIES.map(({ value, level }) => {
              const { label, solid, icon: Icon } = PRIORITY_CONFIG[value];
              const on = filters.priority.includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => { haptic('tap'); patch({ priority: toggleValue(filters.priority, value) }); }}
                  className={cn(
                    'flex h-11 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-lg border px-0.5 t-meta font-medium outline-none transition-[color,background-color,border-color,scale] duration-150 active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]',
                    on ? PRIORITY_SELECTED_CLASS[level] : 'border-border/60 bg-surface text-text-secondary',
                  )}
                >
                  <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full text-white max-[23rem]:hidden', on ? 'bg-white/20' : solid)} aria-hidden="true">
                    <Icon className="size-3 text-white!" strokeWidth={2.75} />
                  </span>
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col pl-5">
          <span className="t-label">Show only</span>
          <div className="flex flex-col divide-y divide-border/50">
            <PhonePickRow rowClassName={ROW_CLASS} label="Status" title="Which status?" placeholder="Any" noneLabel="Any" options={STATUSES} selected={filters.status === 'all' ? [] : [filters.status]} onChange={([id]) => patch({ status: (id as TicketFilters['status'] | undefined) ?? 'all' })} />
            {people.length > 0 && (
              <>
                <PhonePickRow multiple rowClassName={ROW_CLASS} label="Assigned to" title="Who is doing it?" placeholder="Anyone" options={people} selected={filters.assigneeIds} onChange={(assigneeIds) => patch({ assigneeIds })} searchPlaceholder="Search people" />
                <PhonePickRow multiple rowClassName={ROW_CLASS} label="Sent by" title="Who sent it?" placeholder="Anyone" options={people} selected={filters.raisedByIds} onChange={(raisedByIds) => patch({ raisedByIds })} searchPlaceholder="Search people" />
              </>
            )}
            {!!departments?.length && <PhonePickRow rowClassName={ROW_CLASS} label="Team" title="Which team?" placeholder="Any" noneLabel="Any" options={departments.map((d) => ({ value: d.id, label: d.name }))} selected={one(filters.departmentId)} onChange={([id]) => patch({ departmentId: id ?? '' })} searchPlaceholder="Search teams" />}
            {knownCategories.length > 0 && <PhonePickRow rowClassName={ROW_CLASS} label="Category" title="Which category?" placeholder="Any" noneLabel="Any" options={knownCategories.map((c) => ({ value: c.id, label: c.name }))} selected={one(filters.categoryId)} onChange={([id]) => patch({ categoryId: id ?? '', subcategoryId: '' })} searchPlaceholder="Search categories" />}
            {problems.length > 0 && <PhonePickRow rowClassName={ROW_CLASS} label="Problem" title="Which problem?" placeholder="Any" noneLabel="Any" options={problems.map((s) => ({ value: s.id, label: s.name }))} selected={one(filters.subcategoryId)} onChange={([id]) => patch({ subcategoryId: id ?? '' })} />}
            {!!tags?.length && <PhonePickRow multiple rowClassName={ROW_CLASS} label="Labels" title="Which labels?" placeholder="Any" options={tags.map((tag) => ({ value: tag.id, label: tag.name, lead: <LabelDisc tag={tag} /> }))} selected={filters.labelIds} onChange={(labelIds) => patch({ labelIds })} searchPlaceholder="Search labels" />}
          </div>
        </div>

        <div className="flex flex-col pl-5">
          <span className="t-label">List</span>
          <div className="flex flex-col divide-y divide-border/50">
            <PhonePickRow rowClassName={ROW_CLASS} label="Sort by" title="Sort by" options={SORTS} selected={[organizer.sort]} onChange={([key]) => organizer.setSort(key as TicketSortKey)} />
            {canExport && (
              <button type="button" onClick={() => { close(); onExport(); }} className="flex min-h-13 cursor-pointer items-center gap-3 pr-5 text-left text-base text-text outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40">
                <span className="min-w-0 flex-1">Export to a file</span>
                <Download size={16} className="shrink-0 text-text-light" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
};
