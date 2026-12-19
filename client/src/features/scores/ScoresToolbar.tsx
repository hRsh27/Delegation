import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DateRangePicker, type DateRangeValue } from '../../components';
import { SelectDropdown } from '../../components/dropdown';
import { SlidingTabs } from '../../components/slidingTabs';
import { ChoiceChip, ChoiceWrap, OptionSection, OptionsSheet } from '../../components/optionsSheet';
import type { ExplorerModule, ExplorerRecurrence, ExplorerView } from '../../api/scores';
import { PeriodTabControl } from '../dashboard/PeriodTabControl';
import { windowFor } from '../dashboard/scorePeriods';
import { periodOf, RECURRENCE_OPTIONS, scopeOf, stepWindow, VIEW_LABEL, type WindowScope } from './scoresDisplay';

interface Option { value: string; label: string }
type ModuleChoice = 'all' | ExplorerModule;
type ShowAs = 'list' | 'matrix';

const SCOPES: readonly WindowScope[] = ['week', 'month', 'quarter', 'year', 'custom'];
const SCOPE_LABEL: Record<WindowScope, string> = { day: 'Day', week: 'Week', month: 'Month', quarter: 'Quarter', year: 'Year', custom: 'Custom' };
const SCOPE_SHORT: Partial<Record<WindowScope, string>> = { quarter: 'Qtr', custom: 'Range' };
const VIEW_SHORT: Partial<Record<ExplorerView, string>> = { department: 'Depts', checklist: 'Lists' };
const MODULES: readonly ModuleChoice[] = ['all', 'checklist', 'ticket', 'delegation'];
const MODULE_LABEL: Record<ModuleChoice, string> = { all: 'All', checklist: 'Checklists', ticket: 'Tickets', delegation: 'Delegations' };
const SHOW_AS: readonly ShowAs[] = ['list', 'matrix'];
const SHOW_AS_LABEL: Record<ShowAs, string> = { list: 'List', matrix: 'Fill matrix' };
const SELECT = 'w-48';

interface ScoresToolbarProps {
  from: string;
  to: string;
  today: string;
  /** The window in words, for custom dates that are not a week, month, quarter or year. */
  label: string;
  range: DateRangeValue;
  onWindow: (from: string, to: string) => void;
  onRange: (range: DateRangeValue) => void;
  view: ExplorerView;
  views: readonly ExplorerView[];
  onView: (view: ExplorerView) => void;
  canMatrix: boolean;
  matrix: boolean;
  onMatrix: (on: boolean) => void;
  stores?: Option[];
  departments?: Option[];
  storeId: string;
  departmentId: string;
  module: ExplorerModule | undefined;
  recurrence: ExplorerRecurrence;
  onChange: (next: { store?: string; dept?: string; module?: ExplorerModule | ''; rec?: ExplorerRecurrence }) => void;
  onClear: () => void;
  note?: string;
  updatedAt: number | null;
  isRefreshing: boolean;
  onRefresh: () => void;
  actions?: ReactNode;
}

const ICON_BUTTON = 'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border/60 bg-surface text-text-muted outline-none transition-colors duration-150 hover:border-border-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40';

export const ScoresToolbar = ({
  from, to, today, label, range, onWindow, onRange, view, views, onView, canMatrix, matrix, onMatrix, stores, departments,
  storeId, departmentId, module, recurrence, onChange, onClear, note, updatedAt, isRefreshing, onRefresh, actions,
}: ScoresToolbarProps) => {
  const [pickingCustom, setPickingCustom] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<{ base: DateRangeValue; value: DateRangeValue } | null>(null);
  const shownRange = draft && draft.base === range ? draft.value : range;

  const scope = scopeOf(from, to, today);
  const known = periodOf(from, to, today);
  // This year goes without saying: "13 Dec to 19 Dec", not "13 Dec 2026 to 19 Dec 2026".
  const windowLabel = (known ? windowFor(known.period, known.offset, today).label : label).replaceAll(` ${today.slice(0, 4)}`, '');
  const custom = pickingCustom || scope === 'custom';
  const showRecurrence = !module || module === 'checklist';
  const count = [storeId, departmentId, module, recurrence !== 'all' ? recurrence : ''].filter(Boolean).length;

  const step = (direction: -1 | 1) => {
    const next = stepWindow(from, to, direction, today);
    onWindow(next.from, next.to);
  };
  const chooseScope = (next: WindowScope) => {
    if (next === 'custom') {
      setPickingCustom(true);
      return;
    }
    setPickingCustom(false);
    const w = windowFor(next, 0, today);
    onWindow(w.from, w.to);
  };
  const changeRange = (next: DateRangeValue) => {
    if (next.from && next.to) {
      setDraft(null);
      onRange(next);
    } else {
      setDraft({ base: range, value: next });
    }
  };

  const stepLabel = scope === 'custom' ? 'dates' : scope;
  const updated = updatedAt ? `Updated ${new Date(updatedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true })}` : 'Refresh the scores';
  const filtered = count > 0;
  const viewOptions = views.map((v) => ({ value: v, label: VIEW_LABEL[v], shortLabel: VIEW_SHORT[v] }));

  return (
    <section aria-label="Filters" className="flex flex-col gap-3 max-sm:order-first">
      <div className="flex flex-wrap items-center gap-2">
        <PeriodTabControl value={pickingCustom ? 'custom' : scope} options={SCOPES} labels={SCOPE_LABEL} shortLabels={SCOPE_SHORT} onChange={chooseScope} className="w-full sm:w-auto max-sm:justify-between" />
        {/* Own dates show once, in the picker; a set period steps with arrows around its name. */}
        {custom ? (
          <DateRangePicker value={shownRange} onChange={changeRange} placeholder="Pick dates" placeholderIsValue className="min-w-0 flex-1 sm:w-64 sm:flex-none" triggerClassName="min-h-11 w-full" />
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
            <button type="button" onClick={() => step(-1)} className={ICON_BUTTON} aria-label={`Previous ${stepLabel}`}><ChevronLeft className="size-4" aria-hidden="true" /></button>
            <span className="min-w-0 flex-1 text-center t-meta font-display font-semibold leading-snug text-text line-clamp-2 sm:flex-none">{windowLabel}</span>
            <button type="button" onClick={() => step(1)} disabled={to >= today} className={cn(ICON_BUTTON, 'disabled:cursor-not-allowed disabled:opacity-40')} aria-label={`Next ${stepLabel}`}><ChevronRight className="size-4" aria-hidden="true" /></button>
          </div>
        )}
        <span className="hidden sm:block sm:flex-1" aria-hidden />
        {/* Phones keep the period and the view in sight; module, store, department, kind and the matrix sit in one sheet. */}
        <div className="sm:hidden">
          <OptionsSheet
            isOpen={sheetOpen}
            setIsOpen={setSheetOpen}
            activeCount={count}
            subtitle={windowLabel}
            onReset={onClear}
            canReset={filtered}
            triggerLabel="Filters"
            title="Filters"
            iconOnly
            showLabel="Show scores"
          >
            <OptionSection label="Module">
              <ChoiceWrap>
                {MODULES.map((m) => (
                  <ChoiceChip key={m} active={(module ?? 'all') === m} onClick={() => onChange({ module: m === 'all' ? '' : m })}>{MODULE_LABEL[m]}</ChoiceChip>
                ))}
              </ChoiceWrap>
            </OptionSection>
            {canMatrix && (
              <OptionSection label="Show as">
                <ChoiceWrap>
                  {SHOW_AS.map((v) => (
                    <ChoiceChip key={v} active={(matrix ? 'matrix' : 'list') === v} onClick={() => onMatrix(v === 'matrix')}>{SHOW_AS_LABEL[v]}</ChoiceChip>
                  ))}
                </ChoiceWrap>
              </OptionSection>
            )}
            {stores && (
              <OptionSection label="Store">
                <ChoiceWrap>
                  {[{ value: '', label: 'All stores' }, ...stores].map((o) => (
                    <ChoiceChip key={o.value || 'all'} active={storeId === o.value} onClick={() => onChange({ store: o.value })}>{o.label}</ChoiceChip>
                  ))}
                </ChoiceWrap>
              </OptionSection>
            )}
            {departments && (
              <OptionSection label="Department">
                <ChoiceWrap>
                  {[{ value: '', label: 'All departments' }, ...departments].map((o) => (
                    <ChoiceChip key={o.value || 'all'} active={departmentId === o.value} onClick={() => onChange({ dept: o.value })}>{o.label}</ChoiceChip>
                  ))}
                </ChoiceWrap>
              </OptionSection>
            )}
            {showRecurrence && (
              <OptionSection label="Checklist kind">
                <ChoiceWrap>
                  {RECURRENCE_OPTIONS.map((o) => (
                    <ChoiceChip key={o.value} active={recurrence === o.value} onClick={() => onChange({ rec: o.value as ExplorerRecurrence })}>{o.label}</ChoiceChip>
                  ))}
                </ChoiceWrap>
              </OptionSection>
            )}
          </OptionsSheet>
        </div>
        <button type="button" onClick={onRefresh} aria-label={updated} title={updated} className={ICON_BUTTON}>
          <RefreshCw className={cn('size-4', isRefreshing && 'animate-spin motion-reduce:animate-none')} aria-hidden="true" />
        </button>
        {actions}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <SlidingTabs label="View as" value={view} options={viewOptions} onChange={onView} size="sm" fill="stack" className="w-full max-sm:rounded-full sm:w-auto" />
        {canMatrix && <PeriodTabControl value={matrix ? 'matrix' : 'list'} options={SHOW_AS} labels={SHOW_AS_LABEL} onChange={(next) => onMatrix(next === 'matrix')} className="max-sm:hidden" />}
        <span className="hidden sm:block sm:flex-1" aria-hidden />
        <PeriodTabControl value={module ?? 'all'} options={MODULES} labels={MODULE_LABEL} onChange={(next) => onChange({ module: next === 'all' ? '' : next })} className="max-sm:hidden" />
      </div>
      {(stores || departments || showRecurrence) && (
        <div className="hidden items-center gap-2 sm:flex sm:flex-wrap">
          {stores && <div className={SELECT}><SelectDropdown aria-label="Store" value={storeId} onChange={(v) => onChange({ store: v })} options={[{ value: '', label: 'All stores' }, ...stores]} /></div>}
          {departments && <div className={SELECT}><SelectDropdown aria-label="Department" value={departmentId} onChange={(v) => onChange({ dept: v })} options={[{ value: '', label: 'All departments' }, ...departments]} /></div>}
          {showRecurrence && (
            <div className={SELECT}>
              <SelectDropdown aria-label="Checklist kind" value={recurrence} onChange={(v) => onChange({ rec: v })} options={RECURRENCE_OPTIONS.map((o) => ({ value: o.value as ExplorerRecurrence, label: o.label }))} />
            </div>
          )}
          {filtered && (
            <button type="button" onClick={onClear} className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg px-2 t-meta font-display font-semibold text-text-muted outline-none transition-colors duration-150 hover:bg-danger/10 hover:text-danger focus-visible:ring-2 focus-visible:ring-primary-500/40 sm:min-h-9">
              <X className="size-3.5" aria-hidden />
              Clear filters
            </button>
          )}
        </div>
      )}
      {note && <p className="t-meta text-text-muted">{note}</p>}
    </section>
  );
};
