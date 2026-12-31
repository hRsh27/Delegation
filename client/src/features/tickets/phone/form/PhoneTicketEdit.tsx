import { useCallback, useRef, useState } from 'react';
import type { Ticket, UpdateTicketPayload } from '../../../../api/ticket';
import type { AssignableUser } from '../../../../api/users';
import { formatDayTime } from '../../../../lib/dateFormat';
import { useSharedNow } from '../../../../lib/useSharedNow';
import { AssigneeField } from '../../../assignees/AssigneeField';
import { LabelsDropdown } from '../../../tags/LabelsDropdown';
import { useTagsQuery } from '../../../tags/hook';
import { PhoneDueRow } from '../../../tasks/phone/form/PhoneDueRow';
import { PhoneFormGroup, PhoneFormRow } from '../../../tasks/phone/form/PhoneFormRow';
import { LabelsValue, PeopleValue } from '../../../tasks/phone/form/PhoneFormValues';
import { DescriptionEditor, TitleEditor } from '../../../tasks/TaskTextEditors';
import { TicketPriorityChipPicker } from '../../form/TicketPriorityChipPicker';
import { hoursUntil, ticketTat } from '../../ticketDisplay';
import { assigneeNameOf, type NameOf } from '../phoneTicketDisplay';

interface PhoneTicketEditProps {
  ticket: Ticket;
  canChangeDue: boolean;
  canChangePriority: boolean;
  canAssign: boolean;
  canCreateLabels: boolean;
  people: AssignableUser[] | undefined;
  nameOf: NameOf;
  onSave: (payload: UpdateTicketPayload) => Promise<unknown>;
  onDirtyChange: (dirty: boolean) => void;
}

/** Editing on a phone. Every change saves by itself, so there is no Save button to miss. */
export const PhoneTicketEdit = ({ ticket, canChangeDue, canChangePriority, canAssign, canCreateLabels, people, nameOf, onSave, onDirtyChange }: PhoneTicketEditProps) => {
  const now = useSharedNow();
  const { data: tags } = useTagsQuery();
  const unsaved = useRef({ title: false, description: false });
  const [lockedIds] = useState(() => (ticket.tags ?? []).map((t) => t.id));
  const mark = useCallback((field: 'title' | 'description', on: boolean) => {
    unsaved.current[field] = on;
    onDirtyChange(unsaved.current.title || unsaved.current.description);
  }, [onDirtyChange]);
  const onTitleDirty = useCallback((on: boolean) => mark('title', on), [mark]);
  const onDescriptionDirty = useCallback((on: boolean) => mark('description', on), [mark]);

  const current = ticket.tags ?? [];
  const known = [...(tags ?? []), ...current.filter((t) => !tags?.some((k) => k.id === t.id))];
  const assignee = assigneeNameOf(ticket, nameOf);
  const due = ticket.tatDueAt ? new Date(ticket.tatDueAt) : null;
  // A failed save already says so in a toast, and the row goes back to what it was.
  const save = (payload: UpdateTicketPayload) => { onSave(payload).catch(() => undefined); };

  return (
    <div className="flex flex-col gap-3 p-3">
      <PhoneFormGroup>
        <TitleEditor phone minLength={5} value={ticket.title} isViewMode={false} onSave={(title) => onSave({ title })} onDirtyChange={onTitleDirty} />
        <DescriptionEditor phone minLength={10} value={ticket.description ?? ''} onSave={(description) => onSave({ description: description.trim() })} onDirtyChange={onDescriptionDirty} />
      </PhoneFormGroup>

      <PhoneFormGroup>
        {canAssign && (
          <AssigneeField
            single
            selectedIds={ticket.assigneeId ? [ticket.assigneeId] : []}
            onChange={([id]) => { if (id && id !== ticket.assigneeId) save({ assigneeId: id }); }}
            users={people}
            isLoading={!people}
            pickerTitle="Who does it?"
            emptyText="Nobody is in this team yet"
            trigger={<PhoneFormRow label="Assigned to" placeholder="Nobody yet" value={assignee && <PeopleValue names={[assignee]} />} />}
          />
        )}
        {canChangeDue && (
          <PhoneDueRow
            value={due}
            minDate={new Date(now)}
            late={ticketTat(ticket, now).state === 'late'}
            text={due ? formatDayTime(due) : undefined}
            placeholder="No due time"
            onChange={(next) => { if (next && next.getTime() !== due?.getTime() && next.getTime() > Date.now()) save({ tatHours: hoursUntil(next) }); }}
          />
        )}
        <LabelsDropdown
          plain
          tags={known}
          selectedIds={current.map((t) => t.id)}
          lockedIds={lockedIds}
          onChange={(tagIds) => save({ tagIds })}
          canCreate={canCreateLabels}
          trigger={<PhoneFormRow label="Labels" placeholder="None" value={current.length > 0 && <LabelsValue tags={current} />} />}
        />
      </PhoneFormGroup>

      {canChangePriority && (
        <PhoneFormGroup>
          <div className="flex flex-col gap-2 pt-3 pr-4 pb-4">
            <span className="text-sm text-text-muted">Priority</span>
            <TicketPriorityChipPicker oneLine value={ticket.priority} onChange={(priority) => save({ priority })} />
          </div>
        </PhoneFormGroup>
      )}
      {canChangeDue && <p className="px-1 text-sm text-text-muted">Changing the due time restarts the clock and clears the late mark.</p>}
    </div>
  );
};
