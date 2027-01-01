import { useEffect, useRef, useState } from 'react';
import { Input } from '../../../components';
import { DETAIL_ASIDE_CLASS, DETAIL_MAIN_CLASS } from '../../../components/detailLayout';
import { DetailField } from '../../../components/detailLines';
import { AssigneeField } from '../../assignees/AssigneeField';
import { LabelsField } from '../../tags/LabelsField';
import { useTagsQuery } from '../../tags/hook';
import { TaskDescriptionField } from '../../tasks/TaskDescriptionField';
import { FormField } from '../../../components/form';
import { DueDateField } from '../form/DueDateField';
import { TicketPriorityChipPicker } from '../form/TicketPriorityChipPicker';
import { type TicketPriority } from '../form/formConstants';
import { hoursUntil } from '../ticketDisplay';
import type { AssignableUser } from '../../../api/users';
import type { Ticket, UpdateTicketPayload } from '../../../api/ticket';

interface TicketEditFormProps {
  ticket: Ticket;
  formId: string;
  canChangeDue: boolean;
  canChangePriority: boolean;
  canAssign: boolean;
  canCreateLabels: boolean;
  people: AssignableUser[] | undefined;
  onSave: (payload: UpdateTicketPayload) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

const validate = (title: string, description: string) => ({
  title: title.trim().length < 5 ? 'Add a short title (at least 5 characters)' : undefined,
  description: description.trim().length < 10 ? 'Say a bit more about it (at least 10 characters)' : undefined,
});

export const TicketEditForm = ({ ticket, formId, canChangeDue, canChangePriority, canAssign, canCreateLabels, people, onSave, onCancel, onDirtyChange }: TicketEditFormProps) => {
  const formRef = useRef<HTMLFormElement>(null);
  const [openedAt] = useState(ticket.updatedAt);
  const [title, setTitle] = useState(ticket.title);
  const [description, setDescription] = useState(ticket.description ?? '');
  const [priority, setPriority] = useState<TicketPriority>(ticket.priority);
  const [assigneeId, setAssigneeId] = useState(ticket.assigneeId);
  const [currentTags] = useState(ticket.tags ?? []);
  const [tagIds, setTagIds] = useState<string[]>(() => currentTags.map((t) => t.id));
  const { data: tags } = useTagsQuery();
  const [submitted, setSubmitted] = useState(false);
  const [autoFocus] = useState(() => !window.matchMedia('(pointer: coarse)').matches);
  const [initialDue] = useState(() => (ticket.tatDueAt ? new Date(ticket.tatDueAt) : null));
  const [initialStart] = useState(() => (ticket.startDate ? new Date(ticket.startDate) : null));
  const [due, setDue] = useState<Date | null>(initialDue);
  const [start] = useState<Date | null>(initialStart);
  const [dueError, setDueError] = useState<string | undefined>(undefined);

  const errors = validate(title, description);
  const titleChanged = title.trim() !== ticket.title;
  const descriptionChanged = description.trim() !== (ticket.description ?? '').trim();
  const priorityChanged = canChangePriority && priority !== ticket.priority;
  const dueChanged = canChangeDue && !!due && due.getTime() !== (initialDue?.getTime() ?? null);
  const startChanged = canChangeDue && (start?.getTime() ?? null) !== (initialStart?.getTime() ?? null);
  const assigneeChanged = canAssign && assigneeId !== ticket.assigneeId;
  const labelsChanged = tagIds.length !== currentTags.length;
  const unchanged = !assigneeChanged && !labelsChanged && !titleChanged && !descriptionChanged && !priorityChanged && !dueChanged && !startChanged;

  useEffect(() => {
    onDirtyChange(!unchanged);
  }, [unchanged, onDirtyChange]);

  const scrollToFirstError = (field: string) => {
    const anchor = formRef.current?.querySelector<HTMLElement>(`[data-field="${field}"]`);
    if (!anchor) return;
    anchor.scrollIntoView({ behavior: 'smooth', block: 'center' });
    anchor.querySelector<HTMLElement>('input:not([type="file"]), textarea, button')?.focus({ preventScroll: true });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const pastDue = dueChanged && !!due && due.getTime() <= Date.now();
    const startAfterDue = canChangeDue && !!start && !!due && start.getTime() > due.getTime();
    const nextDueError = pastDue
      ? 'Pick a time that is still ahead'
      : startAfterDue ? 'The start has to be before the due time' : undefined;
    setDueError(nextDueError);
    const firstError = errors.title ? 'title' : errors.description ? 'description' : nextDueError ? 'due' : null;
    if (firstError) {
      scrollToFirstError(firstError);
      return;
    }
    if (unchanged) { onCancel(); return; }
    const payload: UpdateTicketPayload = { expectedUpdatedAt: openedAt };
    if (titleChanged) payload.title = title.trim();
    if (descriptionChanged) payload.description = description.trim();
    if (priorityChanged) payload.priority = priority;
    if (assigneeChanged) payload.assigneeId = assigneeId;
    if (labelsChanged) payload.tagIds = tagIds;
    if (dueChanged && due) payload.tatHours = hoursUntil(due);
    if (startChanged) payload.startDate = start ? start.toISOString() : null;
    onSave(payload);
  };

  const knownTags = [...(tags ?? []), ...currentTags.filter((t) => !tags?.some((k) => k.id === t.id))];

  // The form has no box of its own, so its two halves sit in the columns of the sheet.
  return (
    <form ref={formRef} id={formId} onSubmit={submit} className="contents" noValidate>
      <div className={DETAIL_MAIN_CLASS}>
        <div data-field="title">
          <FormField label="Title" htmlFor="edit-ticket-title" required error={submitted ? errors.title : undefined}>
            <Input
              id="edit-ticket-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus={autoFocus}
              className={submitted && errors.title ? 'border-danger' : undefined}
            />
          </FormField>
        </div>
        <div data-field="description">
          <FormField label="Description" htmlFor="edit-ticket-description" required error={submitted ? errors.description : undefined}>
            <TaskDescriptionField
              id="edit-ticket-description"
              value={description}
              onChange={setDescription}
              rows={5}
              containerClassName={submitted && errors.description ? 'border-danger' : undefined}
            />
          </FormField>
        </div>
      </div>

      <div className={DETAIL_ASIDE_CLASS}>
        {canAssign && (
          <DetailField label="Assigned to">
            <AssigneeField single hideLabel selectedIds={assigneeId ? [assigneeId] : []} onChange={(ids) => setAssigneeId(ids[0] ?? null)} users={people} />
          </DetailField>
        )}
        {canChangeDue && (
          <div data-field="due">
            <FormField
              label="Due"
              hint={ticket.tatDueAt ? 'Changing it restarts the clock from now and clears the Late mark.' : undefined}
              error={submitted ? dueError : undefined}
            >
              <DueDateField due={due} onDueChange={(d) => { setDue(d); setDueError(undefined); }} invalid={submitted && !!dueError} />
            </FormField>
          </div>
        )}
        {canChangePriority && (
          <DetailField label="Priority"><TicketPriorityChipPicker fullWidth value={priority} onChange={setPriority} /></DetailField>
        )}
        <DetailField label="Labels">
          <LabelsField hideHeading tags={knownTags} selectedIds={tagIds} onChange={setTagIds} canCreate={canCreateLabels} lockedIds={currentTags.map((t) => t.id)} />
        </DetailField>
      </div>
    </form>
  );
};
