import { Trash2 } from 'lucide-react';
import { Button, Modal, DatePicker } from '../../components';
import { useIsPhone } from '../../lib/useMediaQuery';
import { FormField, FormGroup, ToggleField } from '../../components/form';
import { TaskPriorityChipPicker } from '../tasks/TaskPriorityChipPicker';
import { LabelsField } from '../tags/LabelsField';
import { PhoneNewTodo } from './phone/PhoneNewTodo';
import { TODO_COUNT_FROM, TODO_MAX_LENGTH, useTodoForm } from './useTodoForm';
import type { Todo } from '../../api/todos';

interface TodoFormModalProps {
  todo?: Todo;
  defaultDueDate?: Date;
  onClose: () => void;
}

export const TodoFormModal = (props: TodoFormModalProps) => {
  const isPhone = useIsPhone();
  const form = useTodoForm(props);
  const {
    isEdit, text, changeText, dueDate, setDueDate, priority, setPriority, completed, setCompleted, tagIds, setTagIds, tags,
    canCreateLabels, error, isBusy, isDirty, dueOverdue, finish, handleDelete, handleSubmit,
  } = form;

  if (isPhone && !isEdit) return <PhoneNewTodo form={form} />;

  return (
    <Modal
      open
      onClose={finish}
      size="lg"
      title={isEdit ? 'Edit to-do' : 'New to-do'}
      description="Only you see your to-dos."
      dirty={isDirty && !isBusy}
      submit={{ label: isEdit ? 'Save' : 'Add', spokenLabel: isEdit ? 'Save' : 'Add to-do', form: 'todo-form', isLoading: isBusy }}
      footer={<>{isEdit && (
            <Button type="button" variant="ghost" size="sm" onClick={handleDelete} disabled={isBusy} className="font-display text-danger hover:bg-danger/10 max-sm:h-11">
              <Trash2 size={16} aria-hidden="true" />
              Delete
            </Button>
          )}</>}
    >
      <form id="todo-form" onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <FormGroup>
          <FormField stack label="What needs doing" htmlFor="todo-text" error={error ?? undefined}>
            <textarea
              id="todo-text"
              autoFocus
              rows={2}
              placeholder="e.g. Call the vendor about the display case"
              value={text}
              onChange={(e) => changeText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
              maxLength={TODO_MAX_LENGTH}
              aria-invalid={!!error}
              className="field-box max-h-48 resize-none [field-sizing:content]"
            />
            {text.length > TODO_COUNT_FROM && <span className="self-end t-meta tabular-nums text-text-muted">{text.length}/{TODO_MAX_LENGTH}</span>}
          </FormField>
          {isEdit && <ToggleField id="todo-done" label="Mark as done" checked={completed} onChange={setCompleted} disabled={isBusy} />}
        </FormGroup>

        <FormGroup>
          <FormField label="Due" error={dueOverdue ? 'This time has already passed.' : undefined}>
            <DatePicker due value={dueDate} onChange={setDueDate} minDate={new Date()} invalid={dueOverdue} placeholder="Optional" />
          </FormField>
          <FormField stack label="Priority">
            <TaskPriorityChipPicker value={priority} onChange={setPriority} fullWidth />
          </FormField>
          {(canCreateLabels || tags.length > 0) && (
            <FormField label="Labels">
              <LabelsField hideHeading tags={tags} selectedIds={tagIds} onChange={setTagIds} canCreate={canCreateLabels} />
            </FormField>
          )}
        </FormGroup>
      </form>
    </Modal>
  );
};
