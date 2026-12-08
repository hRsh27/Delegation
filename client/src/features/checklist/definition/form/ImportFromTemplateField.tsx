import { useMemo } from 'react';
import { Combobox, type ComboboxOption } from '../../../../components';
import { SettingRow } from '../builder/SettingRow';
import type { ChecklistTemplate } from '../../../../api/checklistTemplates';

interface ImportFromTemplateFieldProps {
  templates: ChecklistTemplate[] | undefined;
  onImport: (templateId: string) => void;
}

const TARGET_LABEL: Record<ChecklistTemplate['appliesTo'], string> = {
  TASK: 'Tasks',
  TICKET: 'Tickets',
};

export const ImportFromTemplateField = ({ templates, onImport }: ImportFromTemplateFieldProps) => {
  const options = useMemo<ComboboxOption[]>(
    () =>
      (templates ?? [])
        .filter((t) => t.items.length > 0)
        .map((t) => ({
          value: t.id,
          label: `${t.name} (${t.items.length} step${t.items.length !== 1 ? 's' : ''}, ${TARGET_LABEL[t.appliesTo]})`,
        })),
    [templates],
  );
  if (options.length === 0) return null;

  return (
    <SettingRow label={<label htmlFor="import-from-template">Copy a template</label>}>
      <div className="w-full sm:max-w-sm">
        <Combobox
          id="import-from-template"
          value=""
          onChange={onImport}
          options={options}
          placeholder="Add steps from a template…"
        />
      </div>
    </SettingRow>
  );
};
