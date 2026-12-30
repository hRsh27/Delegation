import { createElement, useId, useMemo } from 'react';
import { ChevronDown, Lock, Tag as TagIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TagChip } from '../../components/tagChip';
import { labelSolidClass } from '../../lib/labelColors';
import { labelIconOf } from '../../lib/labelIcons';
import { FIELD_LABEL_CLASS } from '../tasks/taskFormFieldStyles';
import { LabelsDropdown } from './LabelsDropdown';
import { MAX_LABELS } from './maxLabels';
import type { Tag } from '../../api/tags';

/** A picked label: solid in its own colour. */
const PickedLabel = ({ tag, locked }: { tag: Tag; locked: boolean }) => (
  <span className={cn('inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-lg py-0.5 pl-1 pr-2 text-sm font-medium text-white', labelSolidClass(tag))}>
    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white/20" aria-hidden="true">
      {createElement(locked ? Lock : labelIconOf(tag), { className: 'size-3' })}
    </span>
    <span className="min-w-0 truncate">{tag.name}</span>
  </span>
);

interface LabelsFieldProps {
  tags: Tag[];
  selectedIds: string[];
  onChange: (next: string[]) => void;
  canCreate: boolean;
  disabled?: boolean;
  hideHeading?: boolean;
  lockedIds?: string[];
}

export const LabelsField = ({ tags, selectedIds, onChange, canCreate, disabled = false, hideHeading = false, lockedIds }: LabelsFieldProps) => {
  const fieldId = useId();
  const selected = useMemo(() => {
    const byId = new Map(tags.map((t) => [t.id, t]));
    return selectedIds.flatMap((id) => byId.get(id) ?? []);
  }, [tags, selectedIds]);

  // Nothing to pick and no right to make one: the field would only be a heading.
  if (!hideHeading && !canCreate && tags.length === 0) return null;

  const heading = !hideHeading && (
    <label htmlFor={fieldId} className={FIELD_LABEL_CLASS}>
      <TagIcon size={14} className="shrink-0 text-text-light max-sm:hidden" aria-hidden="true" />
      Labels
      {selectedIds.length > 0 && <span className="ml-auto t-meta font-display text-text-muted tabular-nums">{selectedIds.length} of {MAX_LABELS}</span>}
    </label>
  );

  if (disabled) {
    return (
      <div className="flex flex-col gap-2">
        {heading}
        <div className="flex flex-wrap items-center gap-1.5">
          {selected.length ? selected.map((t) => <TagChip key={t.id} tag={t} />) : <span className="t-meta text-text-light">No labels</span>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      {heading}
      <LabelsDropdown
        tags={tags}
        selectedIds={selectedIds}
        onChange={onChange}
        canCreate={canCreate}
        lockedIds={lockedIds}
        trigger={(
          <button
            type="button"
            id={fieldId}
            aria-label={selected.length ? `Labels: ${selected.map((t) => t.name).join(', ')}. Change them` : 'Choose labels'}
            className="group/labels field-box flex cursor-pointer items-center gap-2"
          >
            {selected.length ? (
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                {selected.map((t) => <PickedLabel key={t.id} tag={t} locked={!!lockedIds?.includes(t.id)} />)}
              </span>
            ) : (
              <span className="min-w-0 flex-1 text-left font-normal text-text-light">Choose labels</span>
            )}
            <ChevronDown className="size-4 shrink-0 text-text-muted transition-transform duration-150 group-aria-expanded/labels:rotate-180" aria-hidden />
          </button>
        )}
      />
    </div>
  );
};
