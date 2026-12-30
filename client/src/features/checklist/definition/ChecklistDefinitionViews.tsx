import { memo, useMemo, type MouseEvent } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '../../../context/AuthContext';
import { AvatarStack, DepartmentChip } from '../../../components';
import { TABLE_FRAME_CLASS, TH_CLASS, TH_CORNER_CLASS, TD_CLASS, TR_CLASS, TD_STICKY_CLASS, NUM_CLASS, FIRST_COL_WIDTH_CLASS } from '../../../components/dataTable';
import type { ChecklistDefinition } from '../../../api/checklistDefinitions';
import { plural, smallRateToneClass } from '../checklistDisplay';
import { ChecklistIconTile } from './ChecklistIconTile';
import { CHECKLIST_ICON_MAP } from './checklistIconMap';
import { AddPeopleButton, DefinitionActions } from './DefinitionActions';
import { useDefinitionDelete } from './useDefinitionDelete';
import { longScheduleLabel, scheduleLabel } from './scheduleLabel';
import { definitionState } from './definitionState';

export interface AssigneeFace {
  name: string;
  src?: string | null;
}

export interface DefinitionViewProps {
  definitions: readonly ChecklistDefinition[];
  /** Assignable people by id, for the faces on each card. Ids not in the map (left or deactivated) are skipped. */
  people?: ReadonlyMap<string, AssigneeFace>;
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
      'flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-150',
      selected ? 'border-primary-600 bg-primary-600 text-white' : 'border-border-hover text-transparent',
    )}
  >
    <Check size={14} strokeWidth={3} aria-hidden />
  </span>
);

const rateOf = (d: ChecklistDefinition): number | null => d.currentRate ?? d.completionRate;

// Zero stays neutral: before the first answers come in it means "not started", not "going badly".
const rateTone = (value: number) => (value === 0 ? 'text-text' : value === 100 ? 'text-success' : smallRateToneClass(value));

const RateText = ({ value }: { value: number | null }) =>
  value === null
    ? <span className="text-text-muted">No runs</span>
    : <span className={cn('font-bold tabular-nums', rateTone(value))}>{value}%</span>;

const NameCell = ({ definition, selectionMode, selected, onToggle, onOpen, stretch = false }: {
  definition: ChecklistDefinition;
  selectionMode: boolean;
  selected: boolean;
  onToggle: () => void;
  onOpen: () => void;
  stretch?: boolean;
}) => (
  <div className={cn('flex min-w-0 gap-3', stretch ? 'items-start' : 'items-center')}>
    {selectionMode && !stretch && <SelectBox selected={selected} label={`Select ${definition.name}`} />}
    {!stretch && !selectionMode && <ChecklistIconTile icon={CHECKLIST_ICON_MAP[definition.icon]} name={definition.name} size="dot" />}
    <button
      type="button"
      onClick={selectionMode ? onToggle : onOpen}
      aria-pressed={selectionMode ? selected : undefined}
      title={definition.name}
      data-card-open={stretch || undefined}
      className={cn(
        'min-w-0 break-words text-sm font-display font-bold leading-snug text-text line-clamp-3',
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
    <tr className={cn(TR_CLASS, 'cursor-default transition-colors duration-150 hover:bg-surface-hover/60', selected && 'bg-primary-500/5 hover:bg-primary-500/8', isDeleting && 'pointer-events-none opacity-50')}>
      <td className={cn(TD_CLASS, TD_STICKY_CLASS, FIRST_COL_WIDTH_CLASS)}>
        <NameCell definition={definition} selectionMode={selectionMode} selected={selected} onToggle={() => onToggle(definition.id)} onOpen={() => onOpen(definition.id)} />
      </td>
      <td className={cn(TD_CLASS, 'xl:whitespace-nowrap')}>{scheduleLabel(definition)}</td>
      <td className={cn(TD_CLASS, NUM_CLASS, 'max-lg:hidden')}>{definition.storeIds.length}</td>
      <td className={cn(TD_CLASS, NUM_CLASS, 'max-lg:hidden')}>{definition.items.length}</td>
      <td className={cn(TD_CLASS, 'max-xl:hidden')}>
        {firstDepartment ? (
          <span className="flex items-center gap-1.5">
            <DepartmentChip name={firstDepartment} />
            {moreDepartments > 0 && <span className="t-meta tabular-nums text-text-muted">+{moreDepartments}</span>}
          </span>
        ) : (
          <span className="text-text-muted">{definition.assigneeIds.length === 0 ? 'Nobody yet' : 'None'}</span>
        )}
      </td>
      <td className={cn(TD_CLASS, NUM_CLASS)}><RateText value={rateOf(definition)} /></td>
      <td className={TD_CLASS}>{selectionMode ? null : <DefinitionActions definition={definition} onDelete={() => { void remove(); }} deleting={isDeleting} compact />}</td>
    </tr>
  );
});
TableRow.displayName = 'DefinitionTableRow';

/** Quiet header: a soft band instead of the solid one. */
const HEAD_CLASS = cn(TH_CLASS, 'bg-surface-hover text-text-muted');

export const ChecklistDefinitionTable = memo(({ definitions, selectionMode, selection, onToggleSelected, onOpen }: DefinitionViewProps) => (
  <div className={cn(TABLE_FRAME_CLASS, 'rounded-2xl')}>
    <table className="w-full min-w-[34rem] lg:min-w-[42rem] border-collapse">
      <caption className="sr-only">Recurring checklists</caption>
      <thead>
        <tr>
          <th scope="col" className={cn(HEAD_CLASS, TH_CORNER_CLASS)}>Checklist</th>
          <th scope="col" className={HEAD_CLASS}>Repeats</th>
          <th scope="col" className={cn(HEAD_CLASS, 'text-right max-lg:hidden')}>Stores</th>
          <th scope="col" className={cn(HEAD_CLASS, 'text-right max-lg:hidden')}>Questions</th>
          <th scope="col" className={cn(HEAD_CLASS, 'max-xl:hidden')}>Department</th>
          <th scope="col" className={cn(HEAD_CLASS, 'text-right')}>Completion</th>
          <th scope="col" className={cn(HEAD_CLASS, 'pr-14 text-right')}>Status</th>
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

const RING_R = 15;
const RING_LENGTH = 2 * Math.PI * RING_R;
const ringTone = (value: number) => (value === 100 ? 'stroke-success' : value >= 40 ? 'stroke-primary-500' : 'stroke-warning');

const CompletionRing = ({ value }: { value: number | null }) => (
  <span className="relative flex size-9 shrink-0 items-center justify-center" aria-hidden="true">
    <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" fill="none" strokeWidth={3}>
      <circle cx={18} cy={18} r={RING_R} className="stroke-border/60" />
      {!!value && <circle cx={18} cy={18} r={RING_R} strokeLinecap="round" strokeDasharray={`${(value / 100) * RING_LENGTH} ${RING_LENGTH}`} className={cn('transition-[stroke-dasharray] duration-200 ease-out', ringTone(value))} />}
    </svg>
    {value === 100
      ? <Check size={14} className="text-success" />
      : <span className={cn('t-meta font-display tabular-nums', value === null ? 'text-text-light' : 'font-bold text-text')}>{value ?? '–'}</span>}
  </span>
);

const progressLabel = (d: ChecklistDefinition): string => {
  const rate = rateOf(d);
  if (rate === null) return 'No runs yet';
  return `${rate}% done${d.currentRate === null ? ' overall' : ''}`;
};

const MAX_FACES = 3;
const CARD_FACES = 2;

const namesLabel = (names: readonly string[]): string => {
  if (names.length <= MAX_FACES) return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `${names.slice(0, MAX_FACES).join(', ')} and ${names.length - MAX_FACES} more`;
};

// Who fills the checklist in: round photos (initials when there is no photo), the first three and a "+n".
const AssigneeFaces = ({ ids, people }: { ids: readonly string[]; people?: ReadonlyMap<string, AssigneeFace> }) => {
  const faces = useMemo(
    () => (people ? ids.flatMap((id) => { const p = people.get(id); return p ? [p] : []; }) : []),
    [ids, people],
  );
  if (faces.length === 0) return null;
  const label = `Assigned to ${namesLabel(faces.map((f) => f.name))}`;
  return (
    <span role="img" aria-label={label} title={label} className="flex shrink-0">
      <AvatarStack people={faces} max={faces.length > MAX_FACES ? CARD_FACES : MAX_FACES} size="sm" className="-space-x-1.5" />
    </span>
  );
};

const ListRow = memo(({ definition, people, selectionMode, selected, onToggle, onOpen }: { definition: ChecklistDefinition; people?: ReadonlyMap<string, AssigneeFace>; selectionMode: boolean; selected: boolean; onToggle: (id: string) => void; onOpen: (id: string) => void }) => {
  const { remove, isDeleting } = useDefinitionDelete(definition);
  const state = definitionState(definition);
  const { user } = useAuth();
  const canManage = user?.role === 'ADMIN' || user?.role === 'PC';
  const schedule = longScheduleLabel(definition);
  // The title's stretched ::after is meant to cover the card, but phone browsers send a tap on the footer text to that
  // text instead, so the card opens nothing. Handle taps on the card itself; the title button stays the keyboard path.
  // Taps on the toggle, menu and other controls are theirs, and clicks from portals (menu items, dialogs) are ignored.
  const openFromCard = (e: MouseEvent<HTMLLIElement>) => {
    const target = e.target as HTMLElement;
    if (!e.currentTarget.contains(target)) return;
    if (target.closest('button, a, input, label, [role="switch"], [role="menuitem"]')) return;
    if (selectionMode) onToggle(definition.id); else onOpen(definition.id);
  };
  return (
    <li onClick={openFromCard} className={cn(
      'relative flex h-full cursor-pointer flex-col gap-3 rounded-2xl border border-border/60 bg-surface p-4',
      // Press feedback only when the card itself is pressed (its stretched title button), never when the toggle or menu is.
      'transition-[border-color,background-color,transform] duration-200 ease-out hover:border-primary-500/40 has-[[data-card-open]:active]:scale-[0.985]',
      selected && 'border-primary-500 bg-primary-500/5',
      isDeleting && 'pointer-events-none opacity-50',
    )}>
      <div className="flex items-start gap-3">
        {selectionMode
          ? <span className="flex size-10 shrink-0 items-center justify-center"><SelectBox selected={selected} label={`Select ${definition.name}`} /></span>
          : <ChecklistIconTile icon={CHECKLIST_ICON_MAP[definition.icon]} name={definition.name} className="rounded-full" />}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <NameCell
            definition={definition}
            selectionMode={selectionMode}
            selected={selected}
            onToggle={() => onToggle(definition.id)}
            onOpen={() => onOpen(definition.id)}
            stretch
          />
          <p className="line-clamp-2 break-words t-meta font-display text-text-muted" title={schedule}>{scheduleLabel(definition)}</p>
        </div>
        {selectionMode ? null : <DefinitionActions definition={definition} onDelete={() => { void remove(); }} deleting={isDeleting} compact hideAddPeople />}
      </div>

      {/* How the current run is going, how big the checklist is, and who fills it in. */}
      <div className="mt-auto flex min-w-0 items-center gap-3 border-t border-border/50 pt-3">
        {state !== 'draft' && <CompletionRing value={rateOf(definition)} />}
        <div className="flex min-w-0 flex-1 flex-col">
          {state !== 'draft' && <span className="t-meta font-display font-semibold text-text">{progressLabel(definition)}</span>}
          <span className="t-meta font-display text-text-muted">
            {plural(definition.storeIds.length, 'store')} · {plural(definition.items.length, 'question')}
          </span>
        </div>
        {state === 'draft' && canManage && !selectionMode
          ? <AddPeopleButton id={definition.id} />
          : <AssigneeFaces ids={definition.assigneeIds} people={people} />}
      </div>
    </li>
  );
});
ListRow.displayName = 'DefinitionListRow';

export const ChecklistDefinitionRows = memo(({ definitions, people, selectionMode, selection, onToggleSelected, onOpen }: DefinitionViewProps) => (
  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
    {definitions.map((d) => (
      <ListRow key={d.id} definition={d} people={people} selectionMode={selectionMode} selected={selection.has(d.id)} onToggle={onToggleSelected} onOpen={onOpen} />
    ))}
  </ul>
));
ChecklistDefinitionRows.displayName = 'ChecklistDefinitionRows';
