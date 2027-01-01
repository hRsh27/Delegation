import type { ReactNode } from 'react';
import { LabelsDropdown } from '../../tags/LabelsDropdown';
import { PhoneDueRow } from '../../tasks/phone/form/PhoneDueRow';
import { PhoneFormPriority } from '../../tasks/phone/form/PhoneFormPriority';
import { PhoneFormRow } from '../../tasks/phone/form/PhoneFormRow';
import { LabelsValue } from '../../tasks/phone/form/PhoneFormValues';
import { PhoneTextField } from '../../tasks/phone/form/PhoneTextField';
import { TODO_COUNT_FROM, TODO_MAX_LENGTH } from '../useTodoForm';
import { nearDueText } from './phoneTodoDisplay';
import type { Tag } from '../../../api/tags';
import type { TodoPriority } from '../../../api/todos';
import { RowGroup } from '../../../components/form';

interface PhoneTodoTextProps {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: ReactNode;
  disabled?: boolean;
}

export const PhoneTodoText = ({ value, onChange, onBlur, error, disabled }: PhoneTodoTextProps) => (
  <div>
    <PhoneTextField
      isTitle
      label="What needs doing"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      maxLength={TODO_MAX_LENGTH}
      placeholder="Call the vendor, order bags…"
      error={error}
      disabled={disabled}
    />
    {value.length > TODO_COUNT_FROM && <p className="-mt-1 pr-4 pb-3 text-right t-meta tabular-nums text-text-muted">{value.length}/{TODO_MAX_LENGTH}</p>}
  </div>
);

interface PhoneTodoFieldsProps {
  due: Date | null;
  onDue: (due: Date | null) => void;
  /** Its time has passed and it is still open. */
  late: boolean;
  priority: TodoPriority;
  onPriority: (priority: TodoPriority) => void;
  tags: Tag[];
  tagIds: string[];
  onTags: (ids: string[]) => void;
  canCreateLabels: boolean;
  disabled?: boolean;
}

/** Due, labels and priority, the same on a new to-do and an open one. */
export const PhoneTodoFields = ({ due, onDue, late, priority, onPriority, tags, tagIds, onTags, canCreateLabels, disabled }: PhoneTodoFieldsProps) => (
  <>
    <RowGroup>
      <PhoneDueRow value={due} onChange={onDue} minDate={new Date()} late={late} text={due ? nearDueText(due, new Date()) : undefined} placeholder="No date" disabled={disabled} />
      {(canCreateLabels || tags.length > 0) && (
        <LabelsDropdown
          tags={tags}
          selectedIds={tagIds}
          onChange={onTags}
          canCreate={canCreateLabels}
          trigger={<PhoneFormRow label="Labels" placeholder="None" disabled={disabled} value={tagIds.length > 0 && <LabelsValue tags={tagIds.flatMap((id) => tags.find((t) => t.id === id) ?? [])} />} />}
        />
      )}
    </RowGroup>
    <PhoneFormPriority value={priority} onChange={(next) => onPriority(next as TodoPriority)} disabled={disabled} />
  </>
);
