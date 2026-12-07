import { memo, useMemo, useState } from 'react';
import { Ban, Building2, MessageSquareOff, MessageSquareText, Store, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, EmptyState, InlineError, PageHeader, PANEL_CLASS, Skeleton, SlidingTabs, Switch } from '../../../components';
import { useDepartmentsQuery, useStoresQuery } from '../../tickets/hook';
import { useUpdateNaPolicyMutation } from './hook';

type Kind = 'department' | 'store';

interface Place {
  id: string;
  name: string;
  naAllowed: boolean;
  commentRequired: boolean;
}

const KIND_LOOK: Record<Kind, { label: string; plural: string; icon: LucideIcon }> = {
  department: { label: 'department', plural: 'Departments', icon: Building2 },
  store: { label: 'store', plural: 'Stores', icon: Store },
};

const COLUMN = 'flex w-14 shrink-0 justify-center sm:w-20';
const CHECKBOX = 'size-4 cursor-pointer rounded border-border accent-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50';

interface RowProps {
  place: Place;
  selected: boolean;
  busy: boolean;
  onSelect: (id: string) => void;
  onChange: (ids: string[], patch: { naAllowed?: boolean; naCommentRequired?: boolean }) => void;
}

const PlaceRow = memo(({ place, selected, busy, onSelect, onChange }: RowProps) => (
  <li className={cn('flex min-h-14 items-center gap-2 px-1 py-1.5 transition-colors duration-150 sm:px-2', selected && 'bg-primary-500/5')}>
    <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
      <input type="checkbox" checked={selected} onChange={() => onSelect(place.id)} aria-label={`Select ${place.name}`} className={CHECKBOX} />
    </label>
    <span className="min-w-0 flex-1 t-card font-display font-semibold leading-snug text-text line-clamp-2">{place.name}</span>
    <span className={COLUMN}>
      <label htmlFor={`na-${place.id}`} className="sr-only">N/A allowed for {place.name}</label>
      <Switch id={`na-${place.id}`} checked={place.naAllowed} disabled={busy} onChange={(on) => onChange([place.id], { naAllowed: on })} />
    </span>
    <span className={COLUMN} title={place.naAllowed ? undefined : 'Turn N/A on first'}>
      <label htmlFor={`comment-${place.id}`} className="sr-only">
        Comment needed when {place.name} marks N/A{place.naAllowed ? '' : ' (turn N/A on first)'}
      </label>
      <Switch
        id={`comment-${place.id}`}
        checked={place.naAllowed && place.commentRequired}
        disabled={busy || !place.naAllowed}
        onChange={(on) => onChange([place.id], { naCommentRequired: on })}
      />
    </span>
  </li>
));
PlaceRow.displayName = 'PlaceRow';

const RowsSkeleton = () => (
  <div className={cn(PANEL_CLASS, 'flex flex-col gap-3 p-3')} aria-hidden>
    {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}
  </div>
);

export const ChecklistNaPage = () => {
  const [kind, setKind] = useState<Kind>('department');
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const departments = useDepartmentsQuery();
  const stores = useStoresQuery();
  const mutation = useUpdateNaPolicyMutation();

  const lists = useMemo<Record<Kind, Place[]>>(() => {
    const toPlace = (p: { id: string; name: string; isActive: boolean; checklistNaAllowed?: boolean; checklistNaCommentRequired?: boolean }): Place => ({
      id: p.id,
      name: p.name,
      naAllowed: p.checklistNaAllowed ?? false,
      commentRequired: p.checklistNaCommentRequired ?? true,
    });
    const active = <T extends { isActive: boolean; name: string }>(rows: T[] | undefined) =>
      (rows ?? []).filter((r) => r.isActive).sort((a, b) => a.name.localeCompare(b.name));
    return { department: active(departments.data).map(toPlace), store: active(stores.data).map(toPlace) };
  }, [departments.data, stores.data]);

  const query = kind === 'department' ? departments : stores;
  const places = lists[kind];
  const look = KIND_LOOK[kind];
  const chosen = places.filter((p) => selected.has(p.id));
  const allChosen = places.length > 0 && chosen.length === places.length;

  const switchKind = (next: Kind) => {
    setKind(next);
    setSelected(new Set());
  };

  const toggle = (id: string) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });

  const toggleAll = () => setSelected(allChosen ? new Set() : new Set(places.map((p) => p.id)));

  const save = (ids: string[], patch: { naAllowed?: boolean; naCommentRequired?: boolean }) => {
    if (!ids.length) return;
    mutation.mutate({ departmentIds: kind === 'department' ? ids : [], storeIds: kind === 'store' ? ids : [], ...patch });
  };

  const chosenIds = chosen.map((p) => p.id);
  const busyIds = new Set(mutation.isPending ? [...(mutation.variables?.departmentIds ?? []), ...(mutation.variables?.storeIds ?? [])] : []);

  return (
    <div className="flex w-full max-w-3xl flex-col gap-4 pt-2.5 sm:gap-6">
      <PageHeader
        icon={Ban}
        title="N/A rules"
        subtitle="Choose where people may mark a checklist question N/A (not applicable), and whether they must write why."
      />

      <SlidingTabs
        label="Set the rule by"
        value={kind}
        onChange={switchKind}
        fill="phone"
        options={(['department', 'store'] as const).map((k) => ({
          value: k,
          label: KIND_LOOK[k].plural,
          icon: KIND_LOOK[k].icon,
          badge: lists[k].filter((p) => p.naAllowed).length,
        }))}
      />

      {query.isError && !query.data ? (
        <InlineError message={`We couldn't load the ${look.plural.toLowerCase()}. Check your connection and try again.`} onRetry={() => void query.refetch()} />
      ) : query.isPending ? (
        <RowsSkeleton />
      ) : places.length === 0 ? (
        <EmptyState icon={look.icon} title={`No active ${look.plural.toLowerCase()}`} description={`Add ${look.plural.toLowerCase()} on People & Teams first.`} />
      ) : (
        <section aria-label={`${look.plural} N/A rules`} className={cn(PANEL_CLASS, 'flex flex-col overflow-hidden')}>
          <div className="flex items-center gap-2 border-b border-border/60 bg-surface-hover/50 px-1 py-1 sm:px-2">
            <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-0">
              <span className="flex size-11 shrink-0 items-center justify-center">
                <input
                  type="checkbox"
                  checked={allChosen}
                  ref={(el) => { if (el) el.indeterminate = chosen.length > 0 && !allChosen; }}
                  onChange={toggleAll}
                  className={CHECKBOX}
                />
              </span>
              <span className="truncate t-meta font-display font-semibold text-text-secondary">
                {chosen.length > 0 ? `${chosen.length} of ${places.length} selected` : `Select all ${places.length}`}
              </span>
            </label>
            <span className={cn(COLUMN, 't-meta font-display font-semibold text-text-secondary')}>N/A</span>
            <span className={cn(COLUMN, 't-meta font-display font-semibold text-text-secondary')}>Comment</span>
          </div>

          {chosen.length > 0 && (
            <div role="group" aria-label={`Change ${chosen.length} selected`} className="grid grid-cols-2 gap-2 border-b border-border/60 p-3 sm:flex sm:flex-wrap">
              <Button size="sm" variant="outline" disabled={mutation.isPending} onClick={() => save(chosenIds, { naAllowed: true })} className="pointer-coarse:min-h-11">
                <Ban size={14} aria-hidden /> N/A on
              </Button>
              <Button size="sm" variant="outline" disabled={mutation.isPending} onClick={() => save(chosenIds, { naAllowed: false })} className="pointer-coarse:min-h-11">
                N/A off
              </Button>
              <Button size="sm" variant="outline" disabled={mutation.isPending} onClick={() => save(chosenIds, { naCommentRequired: true })} className="pointer-coarse:min-h-11">
                <MessageSquareText size={14} aria-hidden /> Comment needed
              </Button>
              <Button size="sm" variant="outline" disabled={mutation.isPending} onClick={() => save(chosenIds, { naCommentRequired: false })} className="pointer-coarse:min-h-11">
                <MessageSquareOff size={14} aria-hidden /> No comment
              </Button>
            </div>
          )}

          <ul className="flex flex-col divide-y divide-border/60" aria-label={look.plural}>
            {places.map((p) => (
              <PlaceRow key={p.id} place={p} selected={selected.has(p.id)} busy={busyIds.has(p.id)} onSelect={toggle} onChange={save} />
            ))}
          </ul>
        </section>
      )}

      <ul className="flex flex-col gap-1.5 t-meta text-text-muted">
        <li><span className="font-semibold text-text-secondary">N/A on:</span> every question on that {look.label}&apos;s checklists can be marked N/A. With it off, only questions set to allow N/A in the checklist itself can.</li>
        <li><span className="font-semibold text-text-secondary">Comment off:</span> N/A is one tap, no reason asked. With it on, people must write why.</li>
        <li>When a person&apos;s department and store disagree, comment needed wins. Open checklists pick up the change within a minute; questions already answered keep their answer.</li>
      </ul>
    </div>
  );
};
