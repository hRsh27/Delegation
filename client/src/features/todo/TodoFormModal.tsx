import { Trash2 } from 'lucide-react';
import { Button, Modal, DatePicker, Switch } from '../../components';
import { useIsPhone } from '../../lib/useMediaQuery';
import { FormField } from '../../components/form';
import { QuickDueOptions } from '../tickets/form/QuickDueOptions';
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
      size="md"
      title={isEdit ? 'Edit to-do' : 'New to-do'}
      description="Only you see your to-dos."
      bodyClassName="p-0 sm:p-0 overflow-y-auto"
      dirty={isDirty && !isBusy}
      submit={{ label: isEdit ? 'Save' : 'Add', spokenLabel: isEdit ? 'Save' : 'Add to-do', form: 'todo-form', isLoading: isBusy }}
      footer={<>{isEdit && (
            <Button type="button" variant="ghost" size="sm" onClick={handleDelete} disabled={isBusy} className="mr-auto font-display text-danger hover:bg-danger/10 max-sm:h-11">
              <Trash2 size={16} aria-hidden="true" />
              Delete
            </Button>
          )}</>}
    >
      <form id="todo-form" onSubmit={handleSubmit} className="flex flex-col gap-5 px-5 pb-4 pt-0" noValidate>
        <FormField label="What needs doing" htmlFor="todo-text" required error={error ?? undefined}>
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

        {isEdit && (
          <div className="flex min-h-11 items-center justify-between gap-3 sm:min-h-9">
            <label htmlFor="todo-done" className="t-label">Mark as done</label>
            <Switch id="todo-done" checked={completed} onChange={setCompleted} disabled={isBusy} />
          </div>
        )}

        <FormField
          label="Due"
          optional
          hint="Pick a quick day or choose a date, or leave it open."
          error={dueOverdue ? 'This time has already passed.' : undefined}
        >
          <QuickDueOptions value={dueDate} onPick={setDueDate} />
          <DatePicker
            due
            hideQuickPicks
            value={dueDate}
            onChange={setDueDate}
            minDate={new Date()}
            invalid={dueOverdue}
            placeholder="Pick a day and time"
          />
        </FormField>

        <FormField label="Priority">
          <TaskPriorityChipPicker value={priority} onChange={setPriority} fullWidth />
        </FormField>

        <LabelsField tags={tags} selectedIds={tagIds} onChange={setTagIds} canCreate={canCreateLabels} />
      </form>
    </Modal>
  );
};
