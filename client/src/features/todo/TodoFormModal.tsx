import { ListTodo, Check, CalendarDays, Flag, Trash2 } from 'lucide-react';
import { Button, Modal, DatePicker, Switch } from '../../components';
import { useIsPhone } from '../../lib/useMediaQuery';
import { FormField } from '../tickets/form/FormField';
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
      icon={<ListTodo className="w-5 h-5" />}
      title={isEdit ? 'Edit to-do' : 'New to-do'}
      description="Only you see your to-dos."
      hideDescriptionOnPhone={isEdit}
      bodyClassName="p-0 sm:p-0 overflow-y-auto"
      headerClassName="border-b-0"
      footerClassName="border-t-0"
      closeButtonClassName="sm:hidden"
      dirty={isDirty && !isBusy}
      footer={
        <div className="flex items-center justify-end gap-2 sm:gap-3 w-full">
          {isEdit && (
            <Button type="button" variant="ghost" size="sm" onClick={handleDelete} disabled={isBusy} className="mr-auto font-display text-danger hover:bg-danger/10 max-sm:h-11">
              <Trash2 size={16} aria-hidden="true" />
              Delete
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" onClick={finish} disabled={isBusy} className="hidden sm:inline-flex font-display">
            Cancel
          </Button>
          <Button type="submit" form="todo-form" variant="primary" size="sm" isLoading={isBusy} className="max-sm:flex-1 max-sm:h-11 font-display">
            {!isBusy && <Check size={16} strokeWidth={2.5} />}
            {isEdit ? 'Save' : 'Add to-do'}
          </Button>
        </div>
      }
    >
      <form id="todo-form" onSubmit={handleSubmit} className="flex flex-col gap-5 px-5 pb-4 pt-0" noValidate>
        <FormField label="What needs doing" htmlFor="todo-text" icon={<ListTodo className="text-text-light" />} required error={error ?? undefined}>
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
          icon={<CalendarDays className="text-text-light" />}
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

        <FormField label="Priority" icon={<Flag className="text-text-light" />}>
          <TaskPriorityChipPicker value={priority} onChange={setPriority} fullWidth />
        </FormField>

        <LabelsField tags={tags} selectedIds={tagIds} onChange={setTagIds} canCreate={canCreateLabels} />
      </form>
    </Modal>
  );
};
