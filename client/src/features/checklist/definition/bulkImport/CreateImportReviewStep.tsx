import { Trash2 } from 'lucide-react';
import { Button, DatePicker, Input } from '../../../../components';
import { UserMultiSelect } from '../../../../components/userMultiSelect';
import { SelectDropdown } from '../../../../components/dropdown/SelectDropdown';
import { PANEL_CLASS } from '../../../../components/entityCard';
import { cn } from '@/lib/utils';
import { RECURRENCE_LABEL } from '../../recurrenceRegistry';
import type { AnswerMode } from '../../../../api/checklistCreateImport';
import type { ChecklistRecurrence } from '../../../../api/checklistDefinitions';
import { AnswerTypeSelect, ItemOptionsField, ProofSelect } from './AnswerTypeControls';
import { NEEDS_OPTIONS } from './answerTypes';
import { DEFAULT_EARLY_DAYS, DEFAULT_LATE_DAYS, MAX_EARLY_LATE_DAYS, clampDays } from '../builder/dueWindow';
import {
  SUPPORTED_RECURRENCES, groupProblem, isTimed, plural, timeWindowLabel, toDayKey,
  type AnswerScope, type EditableGroup, type EditableItem,
} from './createImportModel';

export interface ReviewActions {
  updateGroup: (key: string, patch: Partial<EditableGroup>) => void;
  setAnswer: (answer: AnswerMode, scope: AnswerScope) => void;
  setProof: (on: boolean, scope: AnswerScope) => void;
  setOptions: (key: string, id: string, text: string) => void;
  removeItem: (key: string, id: string) => void;
  toggle: (ids: readonly string[], on: boolean) => void;
}

interface ReviewStepProps {
  groups: EditableGroup[];
  rowCount: number;
  warnings: string[];
  selected: ReadonlySet<string>;
  stores: readonly { id: string; name: string }[];
  actions: ReviewActions;
}

const RECURRENCE_OPTIONS = [
  { value: '' as const, label: 'How often?' },
  ...SUPPORTED_RECURRENCES.map((r) => ({ value: r, label: RECURRENCE_LABEL[r] })),
];

const FIELD_LABEL = 't-meta font-display font-semibold text-text-secondary';

// One question: tick, label, type and delete on a fixed grid so every row lines up.
// Phones put the type picker under the label; options always sit under both.
const QuestionRow = ({ item, groupKey, picked, disabled, actions }: {
  item: EditableItem; groupKey: string; picked: boolean; disabled: boolean; actions: ReviewActions;
}) => (
  <li className="grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-x-1 gap-y-1.5 py-2 pr-1 sm:grid-cols-[2.25rem_minmax(0,1fr)_9rem_2.25rem] sm:gap-x-2">
    <label className="col-start-1 row-start-1 flex size-11 cursor-pointer items-center justify-center sm:size-9">
      <input
        type="checkbox"
        checked={picked}
        onChange={() => actions.toggle([item.id], !picked)}
        disabled={disabled}
        aria-label={`Select: ${item.label}`}
        className="size-4 cursor-pointer accent-primary-600 disabled:cursor-not-allowed"
      />
    </label>
    <div className="col-start-2 row-start-1 flex min-w-0 flex-col">
      <span className="text-sm leading-snug text-text">{item.label}</span>
      {item.conflict && <span className="t-meta text-warning">Rows differ, first one used</span>}
    </div>
    <AnswerTypeSelect
      value={item.answer}
      onChange={(next) => actions.setAnswer(next, { itemIds: new Set([item.id]) })}
      label={`Type for ${item.label}`}
      disabled={disabled}
      className="col-span-2 col-start-2 row-start-2 sm:col-span-1 sm:col-start-3 sm:row-start-1"
    />
    <button
      type="button"
      onClick={() => actions.removeItem(groupKey, item.id)}
      aria-label={`Remove: ${item.label}`}
      disabled={disabled}
      className="col-start-3 row-start-1 flex size-11 cursor-pointer items-center justify-center rounded-lg text-text-muted outline-none transition-colors duration-150 hover:bg-danger/10 hover:text-danger focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-40 sm:col-start-4 sm:size-9"
    >
      <Trash2 size={14} aria-hidden />
    </button>
    {NEEDS_OPTIONS.has(item.answer) && (
      <ItemOptionsField
        value={item.optionsText}
        onChange={(text) => actions.setOptions(groupKey, item.id, text)}
        label={`Options for ${item.label}`}
        disabled={disabled}
        className="col-span-2 col-start-2 row-start-3 sm:row-start-2"
      />
    )}
  </li>
);

const StoreChips = ({ group, stores, onChange }: {
  group: EditableGroup; stores: readonly { id: string; name: string }[]; onChange: (ids: string[]) => void;
}) => (
  <div className="flex flex-wrap gap-1.5">
    {stores.map((s) => {
      const active = group.storeIds.includes(s.id);
      return (
        <button
          key={s.id}
          type="button"
          disabled={group.excluded}
          aria-pressed={active}
          onClick={() => onChange(active ? group.storeIds.filter((id) => id !== s.id) : [...group.storeIds, s.id])}
          className={cn(
            'inline-flex h-8 cursor-pointer items-center rounded-full border px-3 t-meta font-display font-semibold outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:h-11',
            active ? 'border-primary-500/60 bg-primary-500/10 text-primary-700 dark:text-primary-300' : 'border-border bg-surface text-text-secondary hover:border-border-hover',
          )}
        >
          {s.name}
        </button>
      );
    })}
  </div>
);

// The due date, early and late days the sheet gave, already filled in and editable per checklist.
const DueFields = ({ group, update }: { group: EditableGroup; update: (patch: Partial<EditableGroup>) => void }) => (
  <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[minmax(0,12rem)_9rem_9rem]">
    <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
      <span className={FIELD_LABEL}>First due</span>
      <DatePicker
        value={group.dueDate ? new Date(`${group.dueDate}T00:00`) : null}
        onChange={(d) => update({ dueDate: toDayKey(d) || null })}
        placeholder="Start date"
        disabled={group.excluded}
        triggerClassName="h-10 rounded-lg px-3 pointer-coarse:h-11"
      />
    </div>
    <Input
      id={`${group.key}-early`}
      type="number"
      inputMode="numeric"
      min={0}
      max={MAX_EARLY_LATE_DAYS}
      label="Shows early (days)"
      value={group.earlyDays ?? DEFAULT_EARLY_DAYS}
      disabled={group.excluded}
      onChange={(e) => update({ earlyDays: clampDays(e.target.value) })}
    />
    <Input
      id={`${group.key}-late`}
      type="number"
      inputMode="numeric"
      min={0}
      max={MAX_EARLY_LATE_DAYS}
      label="Can finish late (days)"
      value={group.lateDays ?? DEFAULT_LATE_DAYS}
      disabled={group.excluded}
      onChange={(e) => update({ lateDays: clampDays(e.target.value) })}
    />
  </div>
);

const GroupCard = ({ group, selected, stores, actions }: {
  group: EditableGroup; selected: ReadonlySet<string>; stores: readonly { id: string; name: string }[]; actions: ReviewActions;
}) => {
  const problem = group.excluded ? null : groupProblem(group);
  const ids = group.items.map((i) => i.id);
  const allPicked = ids.length > 0 && ids.every((id) => selected.has(id));
  const update = (patch: Partial<EditableGroup>) => actions.updateGroup(group.key, patch);
  const notes = [
    { show: isTimed(group), text: timeWindowLabel(group) },
    { show: group.timeConflict, text: 'Rows gave different times, first used' },
    { show: group.timeProblems.length > 0, text: `Couldn't read: ${group.timeProblems.join(', ')}` },
  ].filter((n) => n.show).map((n) => n.text);

  return (
    <article className={cn(PANEL_CLASS, 'flex flex-col gap-3 p-3 sm:p-4', group.excluded && 'opacity-50')}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_auto]">
        <input
          value={group.name}
          onChange={(e) => update({ name: e.target.value })}
          disabled={group.excluded}
          placeholder="Checklist name"
          aria-label="Checklist name"
          className="col-start-1 row-start-1 h-10 min-w-0 rounded-lg border border-border bg-surface px-3 text-sm font-display font-semibold text-text outline-none transition-colors duration-150 hover:border-border-hover focus-visible:border-primary-500 focus-visible:ring-2 focus-visible:ring-primary-500/30 disabled:opacity-60 pointer-coarse:h-11"
        />
        <div className="col-span-2 col-start-1 row-start-2 sm:col-span-1 sm:col-start-2 sm:row-start-1">
          <SelectDropdown<ChecklistRecurrence | ''>
            value={group.recurrence}
            onChange={(v) => update({ recurrence: v })}
            disabled={group.excluded}
            aria-label={`How often ${group.name || 'this checklist'} runs`}
            options={RECURRENCE_OPTIONS}
            triggerClassName="h-10 rounded-lg pointer-coarse:h-11"
            contentClassName="min-w-40"
          />
        </div>
        <Button variant="outline" size="sm" className="col-start-2 row-start-1 h-10 pointer-coarse:h-11 sm:col-start-3" onClick={() => update({ excluded: !group.excluded })}>
          {group.excluded ? 'Include' : 'Skip'}
        </Button>
      </div>

      {(notes.length > 0 || problem) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 t-meta">
          {notes.map((n) => <span key={n} className="text-text-secondary">{n}</span>)}
          {problem && <span className="font-semibold text-warning">{problem}</span>}
        </div>
      )}

      <section className="flex flex-col gap-1.5" aria-label={`Questions in ${group.name || 'this checklist'}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={FIELD_LABEL}>Questions · {group.items.length}</span>
          <div className="grid w-full grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 sm:flex sm:w-auto">
            <Button variant="ghost" size="sm" disabled={group.excluded || ids.length === 0} onClick={() => actions.toggle(ids, !allPicked)} className="pointer-coarse:h-11">
              {allPicked ? 'Clear' : 'Select all'}
            </Button>
            <AnswerTypeSelect
              onChange={(next) => actions.setAnswer(next, { groupKey: group.key })}
              label={`Type for every question in ${group.name || 'this checklist'}`}
              placeholder="Type…"
              disabled={group.excluded}
              className="sm:w-32"
            />
            <ProofSelect
              onChange={(on) => actions.setProof(on, { groupKey: group.key })}
              label={`Photo and remark for every question in ${group.name || 'this checklist'}`}
              disabled={group.excluded}
              className="sm:w-32"
            />
          </div>
        </div>
        <ul className="flex flex-col divide-y divide-border/60 rounded-lg border border-border/60">
          {group.items.map((item) => (
            <QuestionRow key={item.id} item={item} groupKey={group.key} picked={selected.has(item.id)} disabled={group.excluded} actions={actions} />
          ))}
        </ul>
      </section>

      {group.recurrence && !isTimed(group) && <DueFields group={group} update={update} />}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <span className={FIELD_LABEL}>Stores</span>
          <StoreChips group={group} stores={stores} onChange={(storeIds) => update({ storeIds })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className={FIELD_LABEL}>People</span>
          <UserMultiSelect
            storeIds={group.storeIds}
            selected={group.personIds}
            onChange={(personIds) => update({ personIds })}
            all={group.storeIds.length === 0}
            emptyHint="Pick a store first."
          />
        </div>
      </div>
    </article>
  );
};

// Type and Proof, each for every question or only the ticked ones, on one aligned grid.
const BulkGrid = ({ selected, actions }: { selected: ReadonlySet<string>; actions: ReviewActions }) => {
  const selectedCount = selected.size;
  const scopes = [
    { key: 'all', head: 'All', scope: {}, disabled: false },
    { key: 'picked', head: `Selected (${selectedCount})`, scope: { itemIds: selected }, disabled: selectedCount === 0 },
  ] as const;
  return (
    <div className="grid grid-cols-[3.25rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-x-2 gap-y-1.5 sm:grid-cols-[3.25rem_9rem_9rem]">
      <span />
      {scopes.map((s) => <span key={s.key} className={cn(FIELD_LABEL, 'truncate')}>{s.head}</span>)}
      <span className={FIELD_LABEL}>Type</span>
      {scopes.map((s) => (
        <AnswerTypeSelect key={s.key} onChange={(next) => actions.setAnswer(next, s.scope)} label={`Type for ${s.head.toLowerCase()} questions`} placeholder="Set…" disabled={s.disabled} />
      ))}
      <span className={FIELD_LABEL}>Proof</span>
      {scopes.map((s) => (
        <ProofSelect key={s.key} onChange={(on) => actions.setProof(on, s.scope)} label={`Photo and remark for ${s.head.toLowerCase()} questions`} placeholder="Set…" disabled={s.disabled} />
      ))}
    </div>
  );
};

export const CreateImportReviewStep = ({ groups, rowCount, warnings, selected, stores, actions }: ReviewStepProps) => (
  <div className="flex flex-col gap-3">
    {warnings.length > 0 && (
      <ul className="flex flex-col gap-0.5 rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 t-meta text-warning">
        {warnings.map((w) => <li key={w}>{w}</li>)}
      </ul>
    )}

    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="t-meta text-text-secondary">
        {plural(rowCount, 'row')} → <span className="font-semibold text-text">{plural(groups.length, 'checklist')}</span>
      </p>
      <BulkGrid selected={selected} actions={actions} />
    </div>

    <div className="flex flex-col gap-3">
      {groups.map((g) => <GroupCard key={g.key} group={g} selected={selected} stores={stores} actions={actions} />)}
    </div>
  </div>
);
