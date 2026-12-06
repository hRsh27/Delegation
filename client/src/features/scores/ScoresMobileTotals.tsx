import { useId, useState } from 'react';
import { CalendarClock, CheckCheck, CircleDashed, ClipboardCheck, ClipboardList, Clock3, TicketCheck, XCircle, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { IconChip, PANEL_CLASS } from '../../components';
import { ScoreToneChip } from '../dashboard/ScoreToneChip';
import type { ExplorerRow } from '../../api/scores';
import { MODULE_LABEL, SCORE_LABEL, complianceLabel, type ScoreModule } from '../../lib/scoreLabels';
import { CARD_PAD } from './controlStyles';
import { HowCalculated } from './HowCalculated';
import { barTone } from './scoresDisplay';
import { ScorePct } from './ScorePct';

const TAB_ICON: Record<ScoreModule, LucideIcon> = { checklist: ClipboardCheck, ticket: TicketCheck, delegation: ClipboardList };
// The tabs read like the bottom bar, so Delegation stays singular here.
const TAB_LABEL: Record<ScoreModule, string> = { checklist: 'Checklists', ticket: 'Tickets', delegation: 'Delegation' };

const CHIP_CELL = 'h-9 w-full';

interface ScoresMobileTotalsProps {
  total: ExplorerRow;
  modules: readonly ScoreModule[];
  title: string;
  capped: boolean;
}

const FigureRows = ({ module, row }: { module: ScoreModule; row: ExplorerRow }) => {
  const b = row[module];
  const items = [
    { key: 'completion', label: SCORE_LABEL.completion, value: b.completion },
    { key: 'compliance', label: complianceLabel(module), value: b.compliance },
    { key: 'onTime', label: SCORE_LABEL.onTime, value: b.onTimeOfFinishedPct },
  ] as const;
  return (
    <dl className="flex flex-col divide-y divide-border/60 rounded-lg border border-border/60">
      {items.map((f) => (
        <div key={f.key} className="flex min-h-12 items-center gap-3 px-3 py-2">
          <dt className="flex min-w-0 flex-1 items-center gap-1 t-card text-text-secondary">
            <span className="truncate">{f.label}</span>
            <HowCalculated figure={f.key} module={module} />
          </dt>
          <dd className="t-stat font-display leading-none"><ScorePct value={f.value} strong /></dd>
          <span className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-surface-hover" aria-hidden="true">
            <span className={cn('block h-full rounded-full transition-[width] duration-500 ease-out', barTone(f.value))} style={{ width: `${f.value === null ? 0 : Math.max(4, Math.min(100, f.value))}%` }} />
          </span>
        </div>
      ))}
    </dl>
  );
};

const ModulePanel = ({ module, row }: { module: ScoreModule; row: ExplorerRow }) => {
  const b = row[module];
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="t-section font-display font-bold text-text">{MODULE_LABEL[module]}</h3>
        <IconChip icon={CalendarClock} tone="bg-primary-600" label={`${b.due} due`} labelClassName="tabular-nums" />
      </div>
      {b.due === 0 ? (
        <p className="t-meta text-text-muted">Nothing due in this period</p>
      ) : (
        <>
          <FigureRows module={module} row={row} />
          <div className="grid grid-cols-3 gap-2">
            <IconChip className={CHIP_CELL} icon={CheckCheck} tone="bg-success" label={`${b.done} done`} labelClassName="tabular-nums" />
            <IconChip className={CHIP_CELL} icon={Clock3} tone="bg-warning" label={`${b.late} late`} labelClassName="tabular-nums" />
            <IconChip className={CHIP_CELL} icon={XCircle} tone="bg-danger" label={`${b.notDone} not done`} labelClassName="tabular-nums" />
            {b.open ? <IconChip className={cn(CHIP_CELL, 'col-span-3')} icon={CircleDashed} tone="bg-text-muted" label={`${b.open} open, not counted yet`} labelClassName="tabular-nums" /> : null}
          </div>
        </>
      )}
    </div>
  );
};

/** Phone layout of the totals: one tab per module, its figures in a boxed table, then the combined score. */
export const ScoresMobileTotals = ({ total, modules, title, capped }: ScoresMobileTotalsProps) => {
  const [picked, setPicked] = useState<ScoreModule>(modules[0]);
  const active = modules.includes(picked) ? picked : modules[0];
  const baseId = useId();
  const panelId = `${baseId}-panel`;

  return (
    <div className="flex flex-col gap-3 sm:hidden">
      <section aria-label={`${title}, by module`} className={cn(PANEL_CLASS, 'flex flex-col overflow-hidden')}>
        {modules.length > 1 && (
          <div role="tablist" aria-label="Module" className={cn('grid divide-x divide-border/60 border-b border-border/60', modules.length === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
            {modules.map((m) => {
              const b = total[m];
              const Icon = TAB_ICON[m];
              const selected = m === active;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  id={`${baseId}-${m}`}
                  aria-selected={selected}
                  aria-controls={panelId}
                  onClick={() => setPicked(m)}
                  className={cn(
                    'flex min-h-14 min-w-0 cursor-pointer items-center gap-2 px-2.5 py-2 text-left outline-none transition-colors duration-200 ease-out focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40',
                    selected ? 'bg-surface-hover/60 ring-2 ring-inset ring-success' : 'hover:bg-surface-hover/40',
                  )}
                >
                  <Icon className={cn('size-5 shrink-0', selected ? 'text-text' : 'text-text-muted')} aria-hidden="true" />
                  <span className="flex min-w-0 flex-col">
                    <span className={cn('truncate t-card font-display', selected ? 'font-bold text-text' : 'font-semibold text-text-secondary')}>{TAB_LABEL[m]}</span>
                    <span className="t-meta font-display"><ScorePct value={b.due === 0 ? null : b.completion} strong={selected} className={selected ? undefined : 'text-text-secondary'} /></span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <div id={panelId} role={modules.length > 1 ? 'tabpanel' : undefined} aria-labelledby={modules.length > 1 ? `${baseId}-${active}` : undefined} className="p-3">
          <ModulePanel module={active} row={total} />
        </div>
      </section>

      <section aria-label={`${title}, overall score`} className={cn(PANEL_CLASS, 'flex items-start justify-between gap-3', CARD_PAD)}>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="t-section font-display font-bold text-text line-clamp-2 leading-snug">{title}</h2>
          <p className="t-meta text-text-muted">
            {modules.length > 1 ? 'All modules combined' : MODULE_LABEL[modules[0]]}
            {capped && '. Counted up to today'}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="t-stat font-display"><ScorePct value={total.overall} strong /></span>
          <ScoreToneChip value={total.overall} />
          <span className="flex items-center gap-0.5 t-meta text-text-muted">
            {SCORE_LABEL.overall}
            <HowCalculated figure="overall" />
          </span>
        </div>
      </section>
    </div>
  );
};
