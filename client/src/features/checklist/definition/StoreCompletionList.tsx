import { memo, useMemo } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';
import { PANEL_CLASS } from '../../../components';
import { useSharedNow } from '../../../lib/useSharedNow';
import { formatPeriodSpan, getInstanceView, type InstanceView } from '../checklistDisplay';
import type { ChecklistInstance } from '../../../api/checklistInstances';

type StoreState = 'done' | 'progress' | 'todo' | 'missed' | 'opens' | 'none';

// Text colour for the status word and the left accent. No icons: the word carries the state.
const STATE_LOOK: Record<StoreState, { text: string; accent: string }> = {
  done: { text: 'text-success', accent: 'border-l-success' },
  progress: { text: 'text-primary-700 dark:text-primary-300', accent: 'border-l-primary-500' },
  todo: { text: 'text-text-secondary', accent: 'border-l-border-hover' },
  missed: { text: 'text-danger', accent: 'border-l-danger' },
  opens: { text: 'text-text-secondary', accent: 'border-l-border-hover' },
  none: { text: 'text-text-muted', accent: 'border-l-border' },
};

interface StoreRow {
  storeId: string;
  name: string;
  state: StoreState;
  label: string;
  period: string | null;
  href: string | null;
  recentDone: number;
  recentTotal: number;
}

const isDone = (view: InstanceView) => view.chipStatus === 'completed';

const summarize = (storeId: string, name: string, runs: ChecklistInstance[], now: number): StoreRow => {
  if (!runs.length) {
    return { storeId, name, state: 'none', label: 'No run yet', period: null, href: null, recentDone: 0, recentTotal: 0 };
  }
  const views = runs.map((run) => ({ run, view: getInstanceView(run, now) }));
  const recentDone = views.filter((v) => isDone(v.view)).length;
  const latestStart = Math.max(...runs.map((r) => new Date(r.periodStart).getTime()));
  const current = views.filter((v) => new Date(v.run.periodStart).getTime() === latestStart);
  const doneNow = current.filter((v) => isDone(v.view)).length;
  const first = current[0]!;
  const open = current.find((v) => !isDone(v.view)) ?? first;
  const href = `/checklists/${open.run.id}`;
  const period = formatPeriodSpan(first.run);
  const base = { storeId, name, period, href, recentDone, recentTotal: runs.length };

  if (doneNow === current.length) {
    return { ...base, state: 'done', label: current.length > 1 ? `Done, all ${current.length}` : 'Done' };
  }
  if (current.every((v) => isDone(v.view) || v.view.closed || v.view.draft)) {
    return { ...base, state: 'missed', label: current.length > 1 ? `Missed, ${doneNow} of ${current.length} done` : 'Missed' };
  }
  const opensOn = current.find((v) => v.view.opensOn)?.view.opensOn;
  if (opensOn && doneNow === 0 && current.every((v) => v.view.done === 0)) {
    return { ...base, state: 'opens', label: `Opens ${opensOn}` };
  }
  if (current.length > 1) {
    const started = doneNow > 0 || current.some((v) => v.view.done > 0);
    return { ...base, state: started ? 'progress' : 'todo', label: `${doneNow} of ${current.length} done` };
  }
  const { done, total } = first.view;
  return done > 0
    ? { ...base, state: 'progress', label: `In progress, ${done} of ${total}` }
    : { ...base, state: 'todo', label: 'Not started' };
};

interface StoreCompletionListProps {
  storeIds: string[];
  storeNameById: Map<string, string> | null;
  instances: ChecklistInstance[];
}

export const StoreCompletionList = memo(function StoreCompletionList({ storeIds, storeNameById, instances }: StoreCompletionListProps) {
  const now = useSharedNow();
  const rows = useMemo(() => {
    const byStore = new Map<string, ChecklistInstance[]>();
    for (const run of instances) {
      if (!run.storeId) continue;
      const list = byStore.get(run.storeId) ?? [];
      list.push(run);
      byStore.set(run.storeId, list);
    }
    return storeIds
      .map((id) => summarize(id, storeNameById?.get(id) ?? 'Store', byStore.get(id) ?? [], now))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [storeIds, storeNameById, instances, now]);

  const doneCount = rows.filter((r) => r.state === 'done').length;

  return (
    <section className="flex flex-col gap-3" aria-labelledby="by-store-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="by-store-heading" className="t-card font-display font-bold text-text">By store</h2>
        <p className="t-meta font-display text-text-muted tabular-nums">
          {doneCount} of {rows.length} done<span className="hidden sm:inline"> on their latest run. Each store fills its own copy.</span>
        </p>
      </div>

      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => {
          const look = STATE_LOOK[row.state];
          const body = (
            <>
              <span className="line-clamp-2 break-words t-card font-display font-semibold leading-snug text-text">{row.name}</span>
              <span className={cn('t-meta font-display font-semibold', look.text)}>{row.label}</span>
              <span className="col-span-2 t-meta tabular-nums text-text-muted">
                {row.period ? `${row.period} · ` : ''}
                {row.recentTotal > 0 ? `${row.recentDone} of ${row.recentTotal} recent done` : 'Nothing to fill yet'}
              </span>
            </>
          );
          const card = cn(PANEL_CLASS, 'grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 border-l-4 p-3', look.accent);
          return (
            <li key={row.storeId}>
              {row.href ? (
                <Link
                  to={row.href}
                  viewTransition
                  aria-label={`${row.name}: ${row.label}. Open this store's run`}
                  className={cn(card, 'min-h-11 outline-none transition-[background-color,transform,scale] duration-150 ease-out hover:bg-surface-hover/50 active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40')}
                >
                  {body}
                </Link>
              ) : (
                <div className={card}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
});
