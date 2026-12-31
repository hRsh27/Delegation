import { memo, useMemo, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AvatarStack, DepartmentChip } from '../../../components';
import { TABLE_FRAME_CLASS, TH_CLASS, TH_CORNER_CLASS, TD_CLASS, TR_CLASS, TD_STICKY_CLASS, NUM_CLASS, FIRST_COL_WIDTH_CLASS } from '../../../components/dataTable';
import type { ChecklistDefinition } from '../../../api/checklistDefinitions';
import { complianceToneClass, plural, smallRateToneClass } from '../checklistDisplay';
import { isPointsScored } from '../pointsScore';
import type { AuditScores } from './auditScores';
import { CHECKLIST_CARD_CLASS, CHECKLIST_CARD_GRID, CHECKLIST_CARD_TITLE_CLASS, CHECKLIST_DRAFT_CARD, onCardPress } from './checklistCard';
import { DefinitionActions, DefinitionMenu, NobodyYet } from './DefinitionActions';
import { storesLabel } from './list/storesLabel';
import { useDefinitionDelete } from './useDefinitionDelete';
import { compactScheduleLabel, longScheduleLabel } from './scheduleLabel';
import { definitionState } from './definitionState';
import { DefinitionStatePill } from './DefinitionStatePill';

export interface AssigneeFace {
  name: string;
  src?: string | null;
}

export interface DefinitionViewProps {
  definitions: readonly ChecklistDefinition[];
  /** Assignable people by id, for the faces on each card. Ids not in the map (left or deactivated) are skipped. */
  people?: ReadonlyMap<string, AssigneeFace>;
  storeNames: ReadonlyMap<string, string>;
  selectionMode: boolean;
  selection: ReadonlySet<string>;
  onToggleSelected: (id: string) => void;
  onOpen: (id: string) => void;
  /** The scores of the audits among them, by id. Undefined while they load. */
  auditScores?: ReadonlyMap<string, AuditScores>;
  /** Only audits are listed, so the table has a column for each score. */
  auditsOnly?: boolean;
  /** Cards or rows that come before the checklists. */
  lead?: ReactNode;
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
    <Check size={14} aria-hidden />
  </span>
);

const rateOf = (d: ChecklistDefinition): number | null => d.currentRate ?? d.completionRate;

const auditTone = (value: number | null) => (value === null ? 'text-text-muted' : complianceToneClass(value));
const scoreText = (value: number | null | undefined) => (value == null ? '–' : `${value}%`);

/** What an audit scored and how often it was filled, side by side. */
const AuditFigures = ({ scores }: { scores: AuditScores | undefined }) => (
  <dl className="flex gap-2 sm:gap-5">
    {([['Audit', scores?.auditScore ?? null], ['Fill', scores?.fillScore ?? null]] as const).map(([label, value]) => (
      <div key={label} className="flex min-w-10 flex-col items-center sm:items-end">
        <dd className={cn('order-1 t-card font-display font-bold tabular-nums', auditTone(value))}>{scoreText(value)}</dd>
        <dt className="order-2 whitespace-nowrap t-meta text-text-muted">{label}<span className="max-sm:sr-only"> score</span></dt>
      </div>
    ))}
  </dl>
);

const ScoreCell = ({ value }: { value: number | null | undefined }) => (
  <td className={cn(TD_CLASS, NUM_CLASS, 'font-bold', auditTone(value ?? null))}>{scoreText(value)}</td>
);

const RateText = ({ value }: { value: number | null }) =>
  value === null
    ? <span className="text-text-muted">No runs yet</span>
    : <span className={cn('font-bold tabular-nums', smallRateToneClass(value))}>{value}%</span>;

export const StatusDot = ({ definition }: { definition: ChecklistDefinition }) => (
  <DefinitionStatePill state={definitionState(definition)} />
);

const NameCell = ({ definition, selectionMode, selected, onToggle, onOpen }: {
  definition: ChecklistDefinition;
  selectionMode: boolean;
  selected: boolean;
  onToggle: () => void;
  onOpen: () => void;
}) => (
  <div className="flex min-w-0 items-start gap-3">
    {selectionMode && <SelectBox selected={selected} label={`Select ${definition.name}`} />}
    <button
      type="button"
      onClick={selectionMode ? onToggle : onOpen}
      aria-pressed={selectionMode ? selected : undefined}
      title={definition.name}
      data-view-key={definition.id}
      className="min-w-0 cursor-pointer break-words text-left text-sm font-display font-bold leading-snug text-text outline-none line-clamp-2 focus-visible:ring-2 focus-visible:ring-primary-500/40"
    >
      {definition.name}
    </button>
  </div>
);

const TableRow = memo(({ definition, scores, auditsOnly, storeNames, selectionMode, selected, onToggle, onOpen }: { definition: ChecklistDefinition; scores?: AuditScores; auditsOnly: boolean; storeNames: ReadonlyMap<string, string>; selectionMode: boolean; selected: boolean; onToggle: (id: string) => void; onOpen: (id: string) => void }) => {
  const { remove, isDeleting } = useDefinitionDelete(definition);
  const firstDepartment = definition.departmentNames[0];
  const moreDepartments = definition.departmentNames.length - 1;
  return (
    <tr className={cn(TR_CLASS, 'cursor-default transition-colors duration-150 hover:bg-surface-hover/60 even:bg-surface-hover/30', selected && 'bg-primary-500/5 hover:bg-primary-500/8', isDeleting && 'pointer-events-none opacity-50')}>
      <td className={cn(TD_CLASS, TD_STICKY_CLASS, FIRST_COL_WIDTH_CLASS)}>
        <NameCell definition={definition} selectionMode={selectionMode} selected={selected} onToggle={() => onToggle(definition.id)} onOpen={() => onOpen(definition.id)} />
      </td>
      <td title={longScheduleLabel(definition)} className={cn(TD_CLASS, 'whitespace-nowrap')}>{compactScheduleLabel(definition)}</td>
      <td className={cn(TD_CLASS, 'whitespace-nowrap')}>{storesLabel(definition.storeIds, storeNames)}</td>
      <td className={cn(TD_CLASS, NUM_CLASS)}>{definition.items.length}</td>
      <td className={TD_CLASS}>
        {firstDepartment ? (
          <span className="flex items-center gap-1.5">
            <DepartmentChip name={firstDepartment} />
            {moreDepartments > 0 && <span className="t-meta tabular-nums text-text-muted">+{moreDepartments}</span>}
          </span>
        ) : definition.assigneeIds.length > 0 ? (
          <span className="text-text-muted">None</span>
        ) : selectionMode ? (
          <span className="text-text-muted">Nobody yet</span>
        ) : (
          <NobodyYet definition={definition} />
        )}
      </td>
      <td className={TD_CLASS}><StatusDot definition={definition} /></td>
      {auditsOnly
        ? <><ScoreCell value={scores?.auditScore} /><ScoreCell value={scores?.fillScore} /></>
        : <td className={cn(TD_CLASS, NUM_CLASS)}><RateText value={rateOf(definition)} /></td>}
      <td className={TD_CLASS}>{selectionMode ? null : <DefinitionActions definition={definition} onDelete={() => { void remove(); }} deleting={isDeleting} />}</td>
    </tr>
  );
});
TableRow.displayName = 'DefinitionTableRow';

export const ChecklistDefinitionTable = memo(({ definitions, auditScores, auditsOnly = false, storeNames, selectionMode, selection, onToggleSelected, onOpen, lead }: DefinitionViewProps) => (
  <div className={TABLE_FRAME_CLASS}>
    <table className="w-full min-w-[52rem] border-collapse">
      <caption className="sr-only">{auditsOnly ? 'Audits' : 'Recurring checklists'}</caption>
      <thead>
        <tr>
          <th scope="col" className={cn(TH_CLASS, TH_CORNER_CLASS)}>Checklist</th>
          <th scope="col" className={TH_CLASS}>Repeats</th>
          <th scope="col" className={TH_CLASS}>Stores</th>
          <th scope="col" className={cn(TH_CLASS, 'text-right')}>Questions</th>
          <th scope="col" className={TH_CLASS}>Department</th>
          <th scope="col" className={TH_CLASS}>Status</th>
          {(auditsOnly ? ['Audit score', 'Fill score'] : ['Completion']).map((label) => (
            <th key={label} scope="col" className={cn(TH_CLASS, 'text-right')}>{label}</th>
          ))}
          <th scope="col" className={TH_CLASS}><span className="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        {lead}
        {definitions.map((d) => (
          <TableRow key={d.id} definition={d} scores={auditScores?.get(d.id)} auditsOnly={auditsOnly} storeNames={storeNames} selectionMode={selectionMode} selected={selection.has(d.id)} onToggle={onToggleSelected} onOpen={onOpen} />
        ))}
      </tbody>
    </table>
  </div>
));
ChecklistDefinitionTable.displayName = 'ChecklistDefinitionTable';

const ringTone = (value: number) => {
  const tone = smallRateToneClass(value);
  return tone === 'text-text-secondary' ? 'text-primary-500' : tone;
};

/** How much of the latest run was done: a thin ring with the figure inside. */
const CompletionRing = ({ value }: { value: number }) => (
  <span role="img" aria-label={`${value}% done on the latest run`} title={`${value}% done on the latest run`} className="relative flex size-11 shrink-0 sm:size-12 items-center justify-center">
    <svg viewBox="0 0 48 48" fill="none" strokeWidth="3" className="absolute inset-0 -rotate-90" aria-hidden="true">
      <circle cx="24" cy="24" r="22" className="stroke-border/70" />
      {value > 0 && (
        <circle cx="24" cy="24" r="22" pathLength="100" strokeDasharray={`${value} 100`} strokeLinecap="round" stroke="currentColor" className={ringTone(value)} />
      )}
    </svg>
    <span className={cn('t-meta font-display font-bold tabular-nums', ringTone(value) === 'text-danger' ? 'text-danger' : 'text-text')}>{value}%</span>
  </span>
);

const MAX_FACES = 3;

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
      <AvatarStack people={faces} max={MAX_FACES} size="sm" className="-space-x-1" />
    </span>
  );
};

const ListRow = memo(({ definition, scores, people, storeNames, selectionMode, selected, onToggle, onOpen }: { definition: ChecklistDefinition; scores?: AuditScores; people?: ReadonlyMap<string, AssigneeFace>; storeNames: ReadonlyMap<string, string>; selectionMode: boolean; selected: boolean; onToggle: (id: string) => void; onOpen: (id: string) => void }) => {
  const { remove, isDeleting } = useDefinitionDelete(definition);
  const state = definitionState(definition);
  const rate = rateOf(definition);
  const draftCard = state === 'draft' ? CHECKLIST_DRAFT_CARD : null;
  const press = () => (selectionMode ? onToggle(definition.id) : onOpen(definition.id));
  return (
    <li onClick={onCardPress(press)} className={cn(
      CHECKLIST_CARD_CLASS,
      draftCard?.card,
      selected && 'border-primary-500 bg-primary-500/5',
      isDeleting && 'pointer-events-none opacity-50',
    )}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-none sm:gap-1">
        <div className={cn('flex items-center gap-2 sm:min-h-7 sm:pr-8', draftCard?.top)}>
          <span title={longScheduleLabel(definition)} className={cn('min-w-0 t-meta font-display font-semibold text-primary-700 sm:flex-1 dark:text-primary-300', draftCard && 'flex-1')}>{compactScheduleLabel(definition)}</span>
          <DefinitionStatePill state={state} className={draftCard ? undefined : 'max-sm:h-6'} />
        </div>
        <button
          type="button"
          onClick={press}
          aria-pressed={selectionMode ? selected : undefined}
          title={definition.name}
          data-card-open
          data-view-key={definition.id}
          className={cn(CHECKLIST_CARD_TITLE_CLASS, state === 'paused' ? 'text-text-secondary' : 'text-text')}
        >
          {definition.name}
        </button>
        <span className="t-meta text-text-muted">{storesLabel(definition.storeIds, storeNames)}, {plural(definition.items.length, 'question')}</span>
      </div>

      <div className="flex shrink-0 items-center gap-3 sm:mt-auto sm:min-h-12">
        {state === 'draft' ? (selectionMode ? null : <NobodyYet definition={definition} />) : (
          <>
            <span className="hidden sm:flex"><AssigneeFaces ids={definition.assigneeIds} people={people} /></span>
            <span className="ml-auto flex">{isPointsScored(definition) ? <AuditFigures scores={scores} /> : rate === null ? <span className="t-meta text-text-muted">No runs yet</span> : <CompletionRing value={rate} />}</span>
          </>
        )}
      </div>

      {selectionMode ? (
        <span className={cn('flex px-2 sm:absolute sm:right-4 sm:top-4 sm:px-0', draftCard && 'max-sm:absolute max-sm:right-1 max-sm:top-3.5')}><SelectBox selected={selected} label={`Select ${definition.name}`} /></span>
      ) : (
        <span className={cn('z-10 flex sm:absolute sm:right-1.5 sm:top-3 sm:pointer-coarse:top-2', draftCard?.corner)}><DefinitionMenu definition={definition} onDelete={() => { void remove(); }} deleting={isDeleting} withPause /></span>
      )}
    </li>
  );
});
ListRow.displayName = 'DefinitionListRow';

export const ChecklistDefinitionRows = memo(({ definitions, auditScores, people, storeNames, selectionMode, selection, onToggleSelected, onOpen, lead }: DefinitionViewProps) => (
  <ul className={CHECKLIST_CARD_GRID}>
    {lead}
    {definitions.map((d) => (
      <ListRow key={d.id} definition={d} scores={auditScores?.get(d.id)} people={people} storeNames={storeNames} selectionMode={selectionMode} selected={selection.has(d.id)} onToggle={onToggleSelected} onOpen={onOpen} />
    ))}
  </ul>
));
ChecklistDefinitionRows.displayName = 'ChecklistDefinitionRows';
