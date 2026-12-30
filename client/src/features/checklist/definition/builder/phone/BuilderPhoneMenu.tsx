import { useState } from 'react';
import { ChartNoAxesColumn, CopyPlus, EllipsisVertical, FileClock, History, Smartphone } from 'lucide-react';
import { Dropdown, Segmented } from '../../../../../components';
import { PHONE_ICON_BUTTON } from '../../../../../components/iconButton';
import type { ChecklistDefinition, ChecklistScoringMode } from '../../../../../api/checklistDefinitions';
import type { ChecklistTemplate } from '../../../../../api/checklistTemplates';
import { ImportFromTemplateField } from '../../form/ImportFromTemplateField';
import { RevisionLogDialog } from '../../revisions/RevisionLogDialog';
import type { ItemDraft } from '../../itemDraft';
import { ChecklistPreviewSheet } from '../ChecklistPhonePreview';
import { SCORING_HINT, SCORING_OPTIONS } from '../scoringCopy';
import { PhoneSheet } from './PhoneSheet';

interface BuilderPhoneMenuProps {
  name: string;
  itemDrafts: ItemDraft[];
  scoringMode: ChecklistScoringMode;
  onScoringModeChange: (mode: ChecklistScoringMode) => void;
  templates: ChecklistTemplate[] | undefined;
  onImportTemplate: (templateId: string) => void;
  /** The saved checklist, when one is being edited. */
  existing?: ChecklistDefinition;
  draft?: { label: string; onSave: () => void };
}

type MenuSheet = 'preview' | 'scoring' | 'template' | 'activity';

/** The things a builder needs now and then, kept off the four steps. */
export const BuilderPhoneMenu = ({ name, itemDrafts, scoringMode, onScoringModeChange, templates, onImportTemplate, existing, draft }: BuilderPhoneMenuProps) => {
  const [sheet, setSheet] = useState<MenuSheet | null>(null);
  const close = () => setSheet(null);
  const hasTemplates = (templates ?? []).some((t) => t.items.length > 0);

  return (
    <>
      <Dropdown
        title="More"
        items={[
          { label: 'Preview', icon: Smartphone, onClick: () => setSheet('preview') },
          { label: 'How it scores', icon: ChartNoAxesColumn, onClick: () => setSheet('scoring') },
          ...(hasTemplates ? [{ label: 'Copy a template', icon: CopyPlus, onClick: () => setSheet('template') }] : []),
          ...(existing ? [{ label: 'Activity', icon: History, onClick: () => setSheet('activity') }] : []),
          ...(draft ? [{ label: draft.label, icon: FileClock, onClick: draft.onSave, separatorBefore: true }] : []),
        ]}
        trigger={
          <button type="button" aria-label="More options" className={PHONE_ICON_BUTTON}>
            <EllipsisVertical size={20} aria-hidden="true" />
          </button>
        }
      />
      {sheet === 'preview' && <ChecklistPreviewSheet open onClose={close} name={name} itemDrafts={itemDrafts} />}
      {sheet === 'scoring' && (
        <PhoneSheet title="How it scores" onClose={close}>
          <div className="flex flex-col gap-3">
            <span className="t-label">How it scores</span>
            <Segmented label="How it scores" value={scoringMode} onChange={onScoringModeChange} options={SCORING_OPTIONS} className="w-full [&_[role=radio]]:flex-1 [&_[role=radio]]:px-2" />
            <p className="t-meta text-text-muted">{SCORING_HINT[scoringMode]}</p>
          </div>
        </PhoneSheet>
      )}
      {sheet === 'activity' && existing && <RevisionLogDialog definition={existing} onClose={close} />}
      {sheet === 'template' && (
        <PhoneSheet title="Copy a template" onClose={close}>
          <ImportFromTemplateField templates={templates} onImport={(id) => { onImportTemplate(id); close(); }} />
        </PhoneSheet>
      )}
    </>
  );
};
