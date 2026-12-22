import { Check, PauseCircle, Trash2, UserRound } from 'lucide-react';
import { Button, IconChip, NoticeBanner, Skeleton } from '../../../../components';
import { cn } from '@/lib/utils';
import { SelectedPeopleChips } from '../form/SelectedPeopleChips';
import { RESPONSE_MODE_ICON, RESPONSE_MODE_LABEL } from '../form/formConstants';
import { HiddenPeopleNotice } from './HiddenPeopleNotice';
import { BuilderSection } from './BuilderSection';
import { AssignPicker } from './AssignPicker';
import { onRadioKeyDown } from './radioGroupKeys';
import { useAssignSummary } from './useAssignSummary';
import type { StorePeople } from './useStorePeople';
import { countText } from './countText';
import type { ChecklistResponseMode } from '../../../../api/checklistDefinitions';

interface BuilderAssignPanelProps {
  storeIds: string[];
  assigneeIds: string[];
  onAssigneeIdsChange: (ids: string[]) => void;
  responseMode: ChecklistResponseMode;
  onResponseModeChange: (mode: ChecklistResponseMode) => void;
  people: StorePeople;
}

const MODES: { value: ChecklistResponseMode; hint: string; example: string }[] = [
  { value: 'SHARED', hint: 'One copy per store. When one person finishes it, it is done for everyone.', example: 'Best for a shared job like opening the store.' },
  { value: 'PER_DEPARTMENT', hint: 'Each department among the people chosen fills its own copy.', example: 'Best when every team has its own round.' },
  { value: 'PER_USER', hint: 'Every person chosen fills and submits their own copy.', example: 'Best for personal checks like uniform or cash.' },
];

const orNone = (n: number, caption: string, none: string) => (n === 0 ? none : caption);

export const BuilderAssignPanel = ({ storeIds, assigneeIds, onAssigneeIdsChange, responseMode, onResponseModeChange, people }: BuilderAssignPanelProps) => {
  const { shown, hidden, hiddenMessage, byDepartment, copies, copiesText, isPending } = useAssignSummary({ storeIds, assigneeIds, responseMode, people });
  const peopleTotal = shown.length;
  const departmentTotal = byDepartment.length;
  const tiles = [
    { label: 'People', value: peopleTotal, caption: orNone(peopleTotal, 'to fill it in', 'nobody yet') },
    { label: 'Departments', value: departmentTotal, caption: orNone(departmentTotal, departmentTotal === 1 ? 'department' : 'departments', 'none yet') },
    { label: 'Copies', value: copies, caption: orNone(copies, 'per run', 'none yet') },
  ];

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <dl aria-label="Assignment summary" className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-border/60 bg-border/60">
        {tiles.map((tile) => (
          <div key={tile.label} className="flex min-w-0 flex-col gap-1.5 bg-surface p-3 sm:p-4">
            <dt className="truncate t-meta font-display font-medium text-text-muted">{tile.label}</dt>
            <dd className="t-stat font-display leading-none tabular-nums text-text">{tile.value}</dd>
            <dd className="t-meta font-display text-text-secondary">{tile.caption}</dd>
          </div>
        ))}
      </dl>

      {peopleTotal === 0 && (
        <NoticeBanner tone="warning" icon={PauseCircle}>
          Nobody picked yet. That is fine if their account is not ready: it is saved as a draft and goes live when you add them.
        </NoticeBanner>
      )}
      {hidden.length > 0 && <HiddenPeopleNotice message={hiddenMessage} onRemove={() => onAssigneeIdsChange(shown)} />}

      <BuilderSection
        title="Who fills it in"
        hint="Pick the people who complete each run."
        aside={
          <span className="flex shrink-0 items-center gap-2">
            {peopleTotal > 0 && <IconChip icon={Check} tone="bg-primary-600" label={`${peopleTotal} assigned`} labelClassName="tabular-nums" />}
            {peopleTotal > 0 && (
              <Button variant="ghost" size="sm" onClick={() => onAssigneeIdsChange(hidden)} className="text-danger hover:bg-danger/10 hover:text-danger">
                <Trash2 size={13} aria-hidden />
                Clear
              </Button>
            )}
          </span>
        }
      >
        {isPending && peopleTotal > 0 ? (
          <div className="flex flex-wrap gap-1.5" aria-busy="true">
            {['w-28', 'w-32', 'w-24'].map((w, i) => <Skeleton key={i} className={cn('h-8 rounded-full', w)} />)}
          </div>
        ) : (
          <SelectedPeopleChips ids={shown} label="Assigned people" groupByDepartment onRemove={(id) => onAssigneeIdsChange(assigneeIds.filter((a) => a !== id))} />
        )}

        <AssignPicker storeIds={storeIds} assigneeIds={assigneeIds} onAssigneeIdsChange={onAssigneeIdsChange} people={people} />
      </BuilderSection>

      <BuilderSection title="How many copies" hint="Choose who shares a copy and who gets their own.">
        <div role="radiogroup" aria-label="How many copies" className="grid gap-3 sm:grid-cols-3">
          {MODES.map((m, index) => {
            const on = responseMode === m.value;
            const Icon = RESPONSE_MODE_ICON[m.value];
            return (
              <button
                key={m.value}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                onClick={() => onResponseModeChange(m.value)}
                onKeyDown={(e) => onRadioKeyDown(e, index, MODES.length, (next) => onResponseModeChange(MODES[next].value))}
                className={cn(
                  'relative flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left cursor-pointer transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40',
                  on ? 'border-primary-500/60 bg-primary-500/10' : 'border-border/60 bg-surface hover:border-border-hover',
                )}
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <span className={cn('flex size-9 items-center justify-center rounded-lg', on ? 'bg-primary-600 text-white' : 'bg-surface-hover text-text-secondary')} aria-hidden="true">
                    <Icon size={18} strokeWidth={2.25} />
                  </span>
                  <span className={cn('flex size-5 items-center justify-center rounded-full border-2 transition-colors', on ? 'border-primary-600 bg-primary-600 text-white' : 'border-border-hover')} aria-hidden="true">
                    {on && <Check size={12} strokeWidth={3.5} />}
                  </span>
                </span>
                <span className={cn('text-sm font-display font-bold', on ? 'text-primary-700 dark:text-primary-300' : 'text-text')}>{RESPONSE_MODE_LABEL[m.value]}</span>
                <span className="t-meta font-display leading-relaxed text-text-muted">{m.hint}</span>
                <span className="t-meta font-display font-medium leading-relaxed text-text-secondary">{m.example}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 rounded-xl bg-surface-hover/60 p-3">
          <span className="flex items-center gap-2 t-meta font-display font-semibold text-text-secondary">
            <IconChip icon={RESPONSE_MODE_ICON[responseMode]} tone="bg-primary-600" label={RESPONSE_MODE_LABEL[responseMode]} />
            <span className="tabular-nums">{copies > 0 ? countText(copies, 'copy', 'copies') : 'No copies yet'}</span>
          </span>
          <p className="t-meta font-display leading-relaxed text-text-secondary" aria-live="polite">{copiesText}</p>
          {byDepartment.length > 0 && responseMode === 'PER_DEPARTMENT' && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Departments that get a copy">
              {byDepartment.map(([name, count]) => (
                <li key={name}><IconChip icon={UserRound} tone="bg-primary-600" label={`${name} · ${count}`} labelClassName="tabular-nums" /></li>
              ))}
            </ul>
          )}
        </div>
      </BuilderSection>
    </div>
  );
};
