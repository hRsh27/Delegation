import { useState } from 'react';
import { AlertCircle, Library, ListChecks } from 'lucide-react';
import {
  AddStepButton, Button, ChecklistItemDraftRow, Combobox, RollingCount, STEP_LIST, SmoothRows, emptyChecklistItemDraft, moveDraftItem, type ChecklistItemDraft,
} from '../../components';
import { errorMessage } from '../../lib/queryHelpers';
import { useAddChecklistMutation, useApplyChecklistTemplateMutation, useAssignableUsersQuery, useChecklistTemplatesQuery } from './hook';
import { CARD_CLASS } from '@/components/card';
import { cn } from '@/lib/utils';

/** Makes a checklist on a ticket, from a template or step by step. */
export const NewChecklistForm = ({ ticketId, onClose }: { ticketId: string; onClose: () => void }) => {
  const [title, setTitle] = useState('');
  const [itemDrafts, setItemDrafts] = useState<ChecklistItemDraft[]>([emptyChecklistItemDraft()]);

  const { data: assignableUsers } = useAssignableUsersQuery();
  const { data: templates } = useChecklistTemplatesQuery();
  const addChecklist = useAddChecklistMutation(ticketId);
  const applyTemplate = useApplyChecklistTemplateMutation(ticketId);
  const [templateId, setTemplateId] = useState('');

  const handleApplyTemplate = () => {
    if (!templateId) return;
    applyTemplate.mutate(templateId, { onSuccess: () => setTemplateId('') });
  };

  const updateDraft = (i: number, patch: Partial<ChecklistItemDraft>) =>
    setItemDrafts(drafts => drafts.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));

  const handleRemoveDraft = (i: number) =>
    setItemDrafts(drafts => drafts.filter((_, idx) => idx !== i));

  const handleAdd = () => {
    if (!title.trim()) return;
    const items = itemDrafts
      .filter(d => d.label.trim())
      .map(d => ({
        label: d.label.trim(),
        assigneeId: d.assigneeId || undefined,
        dueAt: d.dueAt ? new Date(d.dueAt).toISOString() : undefined,
        requiredImageCount: Number(d.requiredImageCount) || 0,
        maxImageCount: d.maxImageCount ? Number(d.maxImageCount) : undefined,
        requiresLivePhoto: d.requiresLivePhoto,
      }));
    addChecklist.mutate(
      { title: title.trim(), items: items.length ? items : undefined },
      { onSuccess: onClose },
    );
  };

  return (
    <div className={cn(CARD_CLASS, 'flex flex-col gap-4 sm:gap-5 p-3.5 sm:p-5 min-w-0')}>
      <div className="flex items-center gap-3 pb-4 border-b border-border/60 max-sm:hidden">
        <div className="flex items-center justify-center w-9 h-9 bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400 rounded-lg shrink-0">
          <ListChecks size={18} />
        </div>
        <div className="min-w-0">
          <h4 className="text-base font-display font-bold text-text tracking-tight">New checklist</h4>
          <p className="t-meta text-text-secondary mt-0.5">Define steps, assignees, and photo proof requirements.</p>
        </div>
      </div>

      {!!templates?.length && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-surface-hover/40 rounded-xl border border-border/60">
          <div className="flex items-center gap-2 text-sm font-medium text-text-secondary">
            <Library size={16} className="text-text-muted" />
            Start from a template
          </div>
          <div className="flex items-center gap-2">
            <Combobox
              value={templateId}
              onChange={setTemplateId}
              options={templates.map((t) => ({ value: t.id, label: t.name }))}
              placeholder="Choose a template"
              label="Checklist template"
              searchPlaceholder="Search templates…"
              className="min-w-0 flex-1 sm:w-56 sm:flex-none"
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={handleApplyTemplate}
              disabled={!templateId}
              isLoading={applyTemplate.isPending}
              isSuccess={applyTemplate.isSuccess}
              className="whitespace-nowrap shrink-0"
            >
              Apply
            </Button>
          </div>
        </div>
      )}

      {applyTemplate.isError && (
        <div className="flex items-start gap-2 p-3 bg-danger/10 text-danger rounded-xl border border-danger/20">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <p className="text-sm font-medium">
            {errorMessage(applyTemplate.error, "Couldn't apply the template. Try again.")}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="ticket-checklist-title" className="t-label">
          Checklist title
        </label>
        <input
          id="ticket-checklist-title"
          autoFocus
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="e.g. Pre-dispatch quality check"
          className="field-box"
        />
      </div>

      <div className="flex flex-col gap-2">
        <h5 className="t-label">
          Steps <span className="font-medium tabular-nums text-text-muted"><RollingCount value={itemDrafts.length} /></span>
        </h5>

        <div className={STEP_LIST}>
          <SmoothRows label="Steps" items={itemDrafts} rowKey={(draft) => draft.id} className="flex flex-col divide-y divide-border/60">
            {(draft, i) => (
              <ChecklistItemDraftRow
                index={i}
                draft={draft}
                assignableUsers={assignableUsers}
                canRemove={itemDrafts.length > 1}
                onChange={patch => updateDraft(i, patch)}
                onRemove={() => handleRemoveDraft(i)}
                onMoveUp={() => setItemDrafts(d => moveDraftItem(d, i, 'up'))}
                onMoveDown={() => setItemDrafts(d => moveDraftItem(d, i, 'down'))}
                canMoveUp={i > 0}
                canMoveDown={i < itemDrafts.length - 1}
              />
            )}
          </SmoothRows>
          <AddStepButton onClick={() => setItemDrafts(d => [...d, emptyChecklistItemDraft()])} />
        </div>
      </div>

      {addChecklist.isError && (
        <div className="flex items-start gap-2 p-3 bg-danger/10 text-danger rounded-xl border border-danger/20">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <p className="text-sm font-medium">
            {errorMessage(addChecklist.error, "Couldn't add the checklist. Check the fields and try again.")}
          </p>
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-4 border-t border-border/60">
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={handleAdd}
          disabled={!title.trim()}
          isLoading={addChecklist.isPending}
        >
          Create checklist
        </Button>
      </div>
    </div>
  );
};
