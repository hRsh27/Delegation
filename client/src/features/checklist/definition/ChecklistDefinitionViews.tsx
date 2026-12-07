import { memo } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DepartmentChip } from '../../../components';
import { TABLE_FRAME_CLASS, TH_CLASS, TH_CORNER_CLASS, TD_CLASS, TR_CLASS, TD_STICKY_CLASS, NUM_CLASS, FIRST_COL_WIDTH_CLASS } from '../../../components/dataTable';
import type { ChecklistDefinition } from '../../../api/checklistDefinitions';
import { smallRateToneClass } from '../checklistDisplay';
import { DefinitionActions } from './DefinitionActions';
import { useDefinitionDelete } from './useDefinitionDelete';
import { longScheduleLabel } from './scheduleLabel';
import { definitionState } from './definitionState';
import { DefinitionStatePill } from './DefinitionStatePill';
import { ChecklistIconTile } from './ChecklistIconTile';
import { CHECKLIST_ICON_MAP } from './checklistIconMap';

export interface DefinitionViewProps {
  definitions: readonly ChecklistDefinition[];
  selectionMode: boolean;
  selection: ReadonlySet<string>;
  onToggleSelected: (id: string) => void;
  onOpen: (id: string) => void;
}

const SelectBox = ({ selected, label }: { selected: boolean; label: string }) => (
  <span
    role="checkbox"
    aria-checked={selected}
    aria-label={label}
    className={cn(
      'flex size-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors duration-150',
      selected ? 'border-primary-600 bg-primary-600 text-white' : 'border-border-hover text-transparent',
    )}
  >
    <Check size={14} strokeWidth={3} aria-hidden />
  </span>
);

const rateOf = (d: ChecklistDefinition): number | null => d.currentRate ?? d.completionRate;

const RateText = ({ value }: { value: number | null }) =>
  value === null
    ? <span className="text-text-muted">No runs</span>
    : <span className={cn('font-bold tabular-nums', value === 100 ? 'text-success' : smallRateToneClass(value))}>{value}%</span>;

export const StatusDot = ({ definition }: { definition: ChecklistDefinition }) => (
  <DefinitionStatePill state={definitionState(definition)} />
);

const NameCell = ({ definition, selectionMode, selected, onToggle, onOpen, stretch = false }: {
  definition: ChecklistDefinition;
  selectionMode: boolean;
  selected: boolean;
  onToggle: () => void;
  onOpen: () => void;
  stretch?: boolean;
}) => (
  <div className="flex min-w-0 items-start gap-3">
    {selectionMode && <SelectBox selected={selected} label={`Select ${definition.name}`} />}
    <button
      type="button"
      onClick={selectionMode ? onToggle : onOpen}
      aria-pressed={selectionMode ? selected : undefined}
      title={definition.name}
      className={cn(
        'min-w-0 break-words text-sm font-display font-bold leading-snug text-text line-clamp-2',
        'cursor-pointer text-left outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40',
        stretch && 'after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-primary-500/40',
      )}
    >
      {definition.name}
    </button>
  </div>
);

const TableRow = memo(({ definition, selectionMode, selected, onToggle, onOpen }: { definition: ChecklistDefinition; selectionMode: boolean; selected: boolean; onToggle: (id: string) => void; onOpen: (id: string) => void }) => {
  const { remove, isDeleting } = useDefinitionDelete(definition);
  const firstDepartment = definition.departmentNames[0];
  const moreDepartments = definition.departmentNames.length - 1;
  return (
    <tr className={cn(TR_CLASS, 'cursor-default transition-colors duration-150 hover:bg-surface-hover/60 even:bg-surface-hover/30', selected && 'bg-primary-500/5 hover:bg-primary-500/8', isDeleting && 'pointer-events-none opacity-50')}>
      <td className={cn(TD_CLASS, TD_STICKY_CLASS, FIRST_COL_WIDTH_CLASS)}>
        <NameCell definition={definition} selectionMode={selectionMode} selected={selected} onToggle={() => onToggle(definition.id)} onOpen={() => onOpen(definition.id)} />
      </td>
      <td className={cn(TD_CLASS, 'whitespace-nowrap')}>{longScheduleLabel(definition)}</td>
      <td className={cn(TD_CLASS, NUM_CLASS)}>{definition.storeIds.length}</td>
      <td className={cn(TD_CLASS, NUM_CLASS)}>{definition.items.length}</td>
      <td className={TD_CLASS}>
        {firstDepartment ? (
          <span className="flex items-center gap-1.5">
            <DepartmentChip name={firstDepartment} />
            {moreDepartments > 0 && <span className="t-meta tabular-nums text-text-muted">+{moreDepartments}</span>}
          </span>
        ) : (
          <span className="text-text-muted">{definition.assigneeIds.length === 0 ? 'Nobody assigned' : 'None'}</span>
        )}
      </td>
      <td className={TD_CLASS}><StatusDot definition={definition} /></td>
      <td className={cn(TD_CLASS, NUM_CLASS)}><RateText value={rateOf(definition)} /></td>
      <td className={TD_CLASS}>{selectionMode ? null : <DefinitionActions definition={definition} onDelete={() => { void remove(); }} deleting={isDeleting} compact />}</td>
    </tr>
  );
});
TableRow.displayName = 'DefinitionTableRow';

export const ChecklistDefinitionTable = memo(({ definitions, selectionMode, selection, onToggleSelected, onOpen }: DefinitionViewProps) => (
  <div className={TABLE_FRAME_CLASS}>
    <table className="w-full min-w-[52rem] border-collapse">
      <caption className="sr-only">Recurring checklists</caption>
      <thead>
        <tr>
          <th scope="col" className={cn(TH_CLASS, TH_CORNER_CLASS)}>Checklist</th>
          <th scope="col" className={TH_CLASS}>Repeats</th>
          <th scope="col" className={cn(TH_CLASS, 'text-right')}>Stores</th>
          <th scope="col" className={cn(TH_CLASS, 'text-right')}>Questions</th>
          <th scope="col" className={TH_CLASS}>Department</th>
          <th scope="col" className={TH_CLASS}>Status</th>
          <th scope="col" className={cn(TH_CLASS, 'text-right')}>Completion</th>
          <th scope="col" className={TH_CLASS}><span className="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        {definitions.map((d) => (
          <TableRow key={d.id} definition={d} selectionMode={selectionMode} selected={selection.has(d.id)} onToggle={onToggleSelected} onOpen={onOpen} />
        ))}
      </tbody>
    </table>
  </div>
));
ChecklistDefinitionTable.displayName = 'ChecklistDefinitionTable';

const CompletionMeter = ({ value }: { value: number | null }) => (
  <span className="flex shrink-0 items-center gap-2" title={value === null ? 'No runs yet' : `${value}% done on the latest run`}>
    {value !== null && (
      <span className="h-1.5 w-12 overflow-hidden rounded-full bg-border/70 sm:w-16" aria-hidden="true">
        <span className={cn('block h-full rounded-full', value === 100 ? 'bg-success' : value >= 40 ? 'bg-primary-500' : 'bg-danger')} style={{ width: `${value}%` }} />
      </span>
    )}
    <span className="t-meta font-display"><RateText value={value} />{value !== null && <span className="text-text-muted"> done</span>}</span>
  </span>
);

const ListRow = memo(({ definition, selectionMode, selected, onToggle, onOpen }: { definition: ChecklistDefinition; selectionMode: boolean; selected: boolean; onToggle: (id: string) => void; onOpen: (id: string) => void }) => {
  const { remove, isDeleting } = useDefinitionDelete(definition);
  const state = definitionState(definition);
  const schedule = longScheduleLabel(definition);
  const stores = definition.storeIds.length;
  const questions = definition.items.length;
  return (
    <li className={cn(
      'relative flex h-full flex-col gap-3 rounded-2xl border border-border bg-surface p-3.5 sm:p-4',
      'transition-[border-color,background-color,transform] duration-200 ease-out hover:border-primary-500/40 active:scale-[0.99]',
      selected && 'border-primary-500 bg-primary-500/5',
      isDeleting && 'pointer-events-none opacity-50',
    )}>
      <div className="flex items-start gap-3">
        <ChecklistIconTile icon={CHECKLIST_ICON_MAP[definition.icon]} name={definition.name} size="sm" className="max-sm:hidden" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <NameCell
            definition={definition}
            selectionMode={selectionMode}
            selected={selected}
            onToggle={() => onToggle(definition.id)}
            onOpen={() => onOpen(definition.id)}
            stretch
          />
          <p className="line-clamp-2 break-words t-meta font-display text-text-muted" title={schedule}>{schedule}</p>
        </div>
        {selectionMode ? null : <DefinitionActions definition={definition} onDelete={() => { void remove(); }} deleting={isDeleting} compact />}
      </div>

      {/* One footer line: size of the checklist on the left, how the latest run is going on the right. The toggle above
          already says active or paused, so only a draft gets a pill. */}
      <div className="mt-auto flex min-w-0 items-center gap-3 border-t border-border/50 pt-2.5">
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {state === 'draft' && <DefinitionStatePill state={state} />}
          <span className="truncate t-meta font-display font-medium text-text-secondary">
            {stores} {stores === 1 ? 'store' : 'stores'} · {questions} {questions === 1 ? 'question' : 'questions'}
          </span>
        </span>
        <CompletionMeter value={rateOf(definition)} />
      </div>
    </li>
  );
});
ListRow.displayName = 'DefinitionListRow';

export const ChecklistDefinitionRows = memo(({ definitions, selectionMode, selection, onToggleSelected, onOpen }: DefinitionViewProps) => (
  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
    {definitions.map((d) => (
      <ListRow key={d.id} definition={d} selectionMode={selectionMode} selected={selection.has(d.id)} onToggle={onToggleSelected} onOpen={onOpen} />
    ))}
  </ul>
));
ChecklistDefinitionRows.displayName = 'ChecklistDefinitionRows';
