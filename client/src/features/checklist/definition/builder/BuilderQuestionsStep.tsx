import { useState, type Dispatch, type FocusEvent, type SetStateAction } from 'react';
import { PANEL_CLASS, Segmented } from '../../../../components';
import { cn } from '@/lib/utils';
import type { ChecklistTemplate } from '../../../../api/checklistTemplates';
import type { ChecklistScoringMode } from '../../../../api/checklistDefinitions';
import { ImportFromTemplateField } from '../form/ImportFromTemplateField';
import type { ItemDraft } from '../itemDraft';
import { AddQuestionModal } from './AddQuestionModal';
import { BuilderItemsList } from './BuilderItemsList';
import { BuilderQuestionsAside } from './BuilderQuestionsAside';
import { ChecklistPreviewSheet } from './ChecklistPhonePreview';
import { SettingList, SettingRow } from './SettingRow';
import { QUESTION_TYPES, type QuestionTypeEntry } from './questionTypes';

const SCORING_HINT: Record<ChecklistScoringMode, string> = {
  RULE: 'Each answer is judged against what you marked good.',
  POINTS: 'Ratings are added up into a percentage of the points on offer.',
};

const SCORING_OPTIONS: { value: ChecklistScoringMode; label: string; shortLabel?: string }[] = [
  { value: 'RULE', label: 'Good answers' },
  { value: 'POINTS', label: 'Points out of 100', shortLabel: 'Points /100' },
];

interface BuilderQuestionsStepProps {
  name: string;
  scoringMode: ChecklistScoringMode;
  onScoringModeChange: (mode: ChecklistScoringMode) => void;
  templates: ChecklistTemplate[] | undefined;
  onImportTemplate: (templateId: string) => void;
  itemDrafts: ItemDraft[];
  setItemDrafts: Dispatch<SetStateAction<ItemDraft[]>>;
  onAddItem: (patch: Partial<ItemDraft>) => boolean;
  onUpdateDraft: (key: string, patch: Partial<ItemDraft>) => void;
  onRemoveItem: (key: string) => void;
  sections: string[];
  setSections: Dispatch<SetStateAction<string[]>>;
  activeSection: string | null;
  setActiveSection: Dispatch<SetStateAction<string | null>>;
  storeIds: string[];
  validPersonIds: ReadonlySet<string> | null;
}

export const BuilderQuestionsStep = ({
  name, scoringMode, onScoringModeChange, templates, onImportTemplate,
  itemDrafts, setItemDrafts, onAddItem, onUpdateDraft, onRemoveItem,
  sections, setSections, activeSection, setActiveSection, storeIds, validPersonIds,
}: BuilderQuestionsStepProps) => {
  const [adding, setAdding] = useState<QuestionTypeEntry | null>(null);
  const [previewingAll, setPreviewingAll] = useState(false);
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const addTo = (section: string | null) => {
    setActiveSection(section);
    setAdding(QUESTION_TYPES[0]);
  };
  const trackFocus = (e: FocusEvent<HTMLElement>) => {
    const key = e.target.closest<HTMLElement>('[data-question-key]')?.dataset.questionKey;
    if (key) setFocusedKey(key);
  };

  return (
    <div className="@container/questions flex flex-col gap-4 sm:gap-6">
      <SettingList className={cn(PANEL_CLASS, 'border-border/60 px-4')}>
        <SettingRow label="How this scores">
          <Segmented label="How this scores" value={scoringMode} onChange={onScoringModeChange} options={SCORING_OPTIONS} />
          <p className="t-meta text-text-muted">{SCORING_HINT[scoringMode]}</p>
        </SettingRow>
        <ImportFromTemplateField templates={templates} onImport={onImportTemplate} />
      </SettingList>

      <div className="grid grid-cols-1 items-start gap-6 @3xl/questions:grid-cols-[minmax(0,1fr)_16rem] @5xl/questions:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0" onFocusCapture={trackFocus}>
          <BuilderItemsList
            itemDrafts={itemDrafts}
            setItemDrafts={setItemDrafts}
            onUpdateDraft={onUpdateDraft}
            onRemoveItem={onRemoveItem}
            sections={sections}
            setSections={setSections}
            activeSection={activeSection}
            setActiveSection={setActiveSection}
            storeIds={storeIds}
            validPersonIds={validPersonIds}
            onAddQuestion={addTo}
            onPreviewAll={() => setPreviewingAll(true)}
          />
        </div>
        <BuilderQuestionsAside onPick={setAdding} name={name} itemDrafts={itemDrafts} activeKey={focusedKey} />
      </div>

      {adding && (
        <AddQuestionModal
          entry={adding}
          section={activeSection}
          storeIds={storeIds}
          onClose={() => setAdding(null)}
          onConfirm={(patch) => { if (onAddItem(patch)) setAdding(null); }}
        />
      )}
      {previewingAll && <ChecklistPreviewSheet open onClose={() => setPreviewingAll(false)} name={name} itemDrafts={itemDrafts} />}
    </div>
  );
};
