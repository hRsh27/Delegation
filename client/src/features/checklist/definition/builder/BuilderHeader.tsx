import { ArrowLeft } from 'lucide-react';
import { DefinitionStatePill } from '../DefinitionStatePill';
import { definitionState } from '../definitionState';
import { RevisionLogButton } from '../revisions/RevisionLogButton';
import type { ChecklistDefinition } from '../../../../api/checklistDefinitions';

interface BuilderHeaderProps {
  name: string;
  existing?: ChecklistDefinition;
  copySource?: ChecklistDefinition;
  onBack: () => void;
}

export const BuilderHeader = ({ name, existing, copySource, onBack }: BuilderHeaderProps) => (
  <div className="flex min-w-0 items-center gap-2 sm:gap-3">
    <button
      type="button"
      onClick={onBack}
      aria-label="Back to Recurring Checklists"
      title="Back to Recurring Checklists"
      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-secondary outline-none transition-colors duration-150 hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40"
    >
      <ArrowLeft size={18} aria-hidden="true" />
    </button>
    <div className="flex min-w-0 flex-1 flex-col">
      <h1 className="line-clamp-2 t-card font-display font-bold leading-snug text-text">{name.trim() || existing?.name || 'New checklist'}</h1>
      {copySource && <p className="line-clamp-1 t-meta text-text-muted">Copy of {copySource.name}</p>}
    </div>
    {existing && <RevisionLogButton definition={existing} />}
    {existing && <DefinitionStatePill state={definitionState(existing)} />}
  </div>
);
