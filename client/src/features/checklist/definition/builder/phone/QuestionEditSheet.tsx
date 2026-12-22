import { useState } from 'react';
import { AlertCircle, ArrowDown, ArrowUp, Copy, EllipsisVertical, Smartphone, Trash2 } from 'lucide-react';
import { Dropdown, Textarea } from '../../../../../components';
import { PHONE_ICON_BUTTON } from '../../../../../components/iconButton';
import { patchForEntry, type ItemDraft } from '../../itemDraft';
import { ItemTypeConfigFields } from '../ItemTypeConfigFields';
import { QuestionPhonePreview } from '../QuestionPhonePreview';
import { QuestionTypeMenu } from '../QuestionTypeMenu';
import { questionFieldId } from '../reveal';
import { PhoneSheet } from './PhoneSheet';

interface QuestionEditSheetProps {
  draft: ItemDraft;
  index: number;
  problem: string | null;
  storeIds?: string[];
  validPersonIds?: ReadonlySet<string> | null;
  onChange: (key: string, patch: Partial<ItemDraft>) => void;
  onDuplicate: (key: string) => void;
  onRemove: (key: string) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onClose: () => void;
}

export const QuestionEditSheet = ({
  draft, index, problem, storeIds, validPersonIds, onChange, onDuplicate, onRemove, onMoveUp, onMoveDown, onClose,
}: QuestionEditSheetProps) => {
  const [previewing, setPreviewing] = useState(false);
  const patch = (next: Partial<ItemDraft>) => onChange(draft.key, next);
  const closeThen = (run: (key: string) => void) => () => { onClose(); run(draft.key); };

  return (
    <PhoneSheet
      title={`Question ${index + 1}`}
      onClose={onClose}
      aside={
        <span className="shrink-0">
          <Dropdown
            title={`Question ${index + 1}`}
            items={[
              { label: 'Preview', icon: Smartphone, onClick: () => setPreviewing(true) },
              ...(onMoveUp ? [{ label: 'Move up', icon: ArrowUp, onClick: onMoveUp }] : []),
              ...(onMoveDown ? [{ label: 'Move down', icon: ArrowDown, onClick: onMoveDown }] : []),
              { label: 'Duplicate', icon: Copy, onClick: closeThen(onDuplicate) },
              { label: 'Remove', icon: Trash2, onClick: closeThen(onRemove), variant: 'destructive', separatorBefore: true },
            ]}
            trigger={
              <button type="button" aria-label={`More options for question ${index + 1}`} className={PHONE_ICON_BUTTON}>
                <EllipsisVertical size={20} aria-hidden="true" />
              </button>
            }
          />
        </span>
      }
    >
      <div className="flex flex-col gap-1.5">
        <Textarea
          id={questionFieldId(draft.key)}
          label={`Question ${index + 1}`}
          rows={2}
          value={draft.label}
          onChange={(e) => patch({ label: e.target.value })}
          placeholder="Type the question staff will see"
          aria-invalid={!draft.label.trim()}
        />
        {problem && (
          <p role="alert" className="flex items-start gap-1.5 text-sm font-medium text-danger">
            <span className="flex h-lh shrink-0 items-center"><AlertCircle size={16} aria-hidden="true" /></span>
            {problem}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="t-label">How staff answer</span>
        <QuestionTypeMenu variant="field" draft={draft} onPick={(entry) => patch(patchForEntry(draft, entry))} />
      </div>
      <ItemTypeConfigFields draft={draft} onChange={patch} storeIds={storeIds} validPersonIds={validPersonIds} />
      {previewing && <QuestionPhonePreview draft={draft} open onClose={() => setPreviewing(false)} />}
    </PhoneSheet>
  );
};
