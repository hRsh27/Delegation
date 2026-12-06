import { ArrowLeft, ListChecks } from 'lucide-react';
import { Breadcrumbs, Button, PageHeader } from '../../../../components';
import { definitionState, STATE_LABEL } from '../definitionState';
import type { ChecklistDefinition } from '../../../../api/checklistDefinitions';

interface Props {
  isEditing: boolean;
  isCopying: boolean;
  existing?: ChecklistDefinition;
  copySource?: ChecklistDefinition;
  onBack: () => void;
}

const storesText = (n: number) => `Live in ${n} store${n === 1 ? '' : 's'}`;

const headingOf = ({ isEditing, isCopying, existing, copySource }: Omit<Props, 'onBack'>) => {
  if (isEditing && existing) {
    return {
      crumb: existing.name,
      title: `Editing: ${existing.name}`,
      subtitle: `Version ${existing.version} · ${existing.isActive ? storesText(existing.storeIds.length) : STATE_LABEL[definitionState(existing)]}`,
    };
  }
  if (isCopying) {
    return {
      crumb: 'Duplicate Checklist',
      title: 'Duplicate Checklist',
      subtitle: copySource
        ? `Copied from "${copySource.name}" with its stores, people, schedule and every question. Give it a new name, then save.`
        : 'Build a recurring checklist your team runs on a schedule.',
    };
  }
  return { crumb: 'New Checklist', title: 'New Checklist', subtitle: 'Build a recurring checklist your team runs on a schedule.' };
};

export const BuilderHeader = ({ onBack, ...rest }: Props) => {
  const heading = headingOf(rest);
  return (
    <div className="hidden flex-col gap-3 sm:flex">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/' },
          { label: 'Admin', to: '/admin' },
          { label: 'Recurring Checklists', to: '/admin/scheduled-checklists' },
          { label: heading.crumb },
        ]}
      />
      <PageHeader
        icon={ListChecks}
        title={heading.title}
        subtitle={heading.subtitle}
        actions={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onBack}
            className="font-display"
            aria-label="Back to Recurring Checklists"
          >
            <ArrowLeft size={14} aria-hidden />
            Back to Recurring Checklists
          </Button>
        }
      />
    </div>
  );
};
