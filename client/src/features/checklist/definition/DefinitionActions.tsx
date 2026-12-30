import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Copy, History, MoreVertical, Pencil, Trash2, UserPlus } from 'lucide-react';
import { Dropdown, Switch } from '../../../components';
import { useAuth } from '../../../context/AuthContext';
import { useSetChecklistDefinitionActiveMutation } from '../hook';
import { addPeoplePath, definitionState, STATE_LABEL } from './definitionState';
import { DefinitionStatePill } from './DefinitionStatePill';
import { RevisionLogDialog } from './revisions/RevisionLogDialog';
import type { ChecklistDefinition } from '../../../api/checklistDefinitions';

interface DefinitionActionsProps {
  definition: ChecklistDefinition;
  onDelete: () => void;
  deleting: boolean;
  compact?: boolean;
  /** The card shows its own Add people button in the footer, so only the Draft pill sits beside the menu. */
  hideAddPeople?: boolean;
}

export const AddPeopleButton = ({ id }: { id: string }) => {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => navigate(addPeoplePath(id))}
      className="relative z-10 inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-surface px-4 t-meta font-display font-semibold text-text-secondary outline-none transition-colors duration-150 hover:border-primary-500/40 hover:text-primary-700 focus-visible:ring-2 focus-visible:ring-primary-500/40 active:scale-[0.985] sm:h-9 pointer-coarse:h-11 dark:hover:text-primary-300"
    >
      <UserPlus size={14} aria-hidden />
      Add people
    </button>
  );
};

export const DefinitionActions = ({ definition, onDelete, deleting, compact = false, hideAddPeople = false }: DefinitionActionsProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const setActive = useSetChecklistDefinitionActiveMutation();
  const [activityOpen, setActivityOpen] = useState(false);
  const state = definitionState(definition);
  const { id, name } = definition;

  if (user?.role !== 'ADMIN' && user?.role !== 'PC') {
    return <DefinitionStatePill state={state} />;
  }

  return (
    <div className="relative z-10 flex min-w-0 items-center justify-end gap-1">
      {state === 'draft' ? (
        hideAddPeople ? <DefinitionStatePill state={state} /> : <AddPeopleButton id={id} />
      ) : (
        <label className="flex min-h-8 shrink-0 cursor-pointer items-center gap-2 pl-1 pr-1" title={definition.isActive ? 'Active. Switch off to pause.' : 'Paused. Switch on to resume.'}>
          {compact ? (
            <span className="sr-only">{STATE_LABEL[state]}</span>
          ) : (
            <DefinitionStatePill state={state} />
          )}
          {/* The list flips optimistically, so the switch stays put while saving (no spinner swap) and ignores repeat taps. */}
          <Switch checked={definition.isActive} onChange={(next) => { if (!setActive.isPending) setActive.mutate({ id, isActive: next }); }} />
          <span className="sr-only">{definition.isActive ? 'Pause' : 'Resume'} {name}</span>
        </label>
      )}
      <Dropdown
        align="end"
        items={[
          { label: 'Edit in builder', icon: Pencil, onClick: () => navigate(`/admin/scheduled-checklists/builder/${id}`) },
          { label: 'Duplicate', icon: Copy, onClick: () => navigate(`/admin/scheduled-checklists/builder?copyFrom=${id}`) },
          { label: 'Activity', icon: History, onClick: () => setActivityOpen(true) },
          ...(user?.role === 'ADMIN' ? [{ label: 'Delete', icon: Trash2, variant: 'destructive' as const, separatorBefore: true, onClick: onDelete }] : []),
        ]}
        trigger={
          <button
            type="button"
            aria-label={`More actions for ${name}`}
            disabled={deleting}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted outline-none transition-colors duration-150 hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:opacity-50 sm:size-9 pointer-coarse:size-11"
          >
            <MoreVertical className="size-4" strokeWidth={2.25} aria-hidden />
          </button>
        }
      />
      {activityOpen && <RevisionLogDialog definition={definition} onClose={() => setActivityOpen(false)} />}
    </div>
  );
};
