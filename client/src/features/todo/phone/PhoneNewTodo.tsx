import { useState } from 'react';
import { Button } from '../../../components';
import { useConfirm } from '../../../components/confirmDialog/ConfirmDialog';
import { PhoneFormGroup } from '../../tasks/phone/form/PhoneFormRow';
import type { TodoForm } from '../useTodoForm';
import { PhoneTodoFields, PhoneTodoText } from './PhoneTodoFields';
import { PhoneTodoFrame } from './PhoneTodoFrame';

export const PhoneNewTodo = ({ form }: { form: TodoForm }) => {
  const [typing, setTyping] = useState(false);
  const confirm = useConfirm();
  const { text, changeText, error, isBusy, isDirty, finish, handleSubmit } = form;

  const leave = async () => {
    if (isBusy) return;
    const ok = !isDirty || await confirm({
      title: 'Discard changes?',
      description: 'What you entered here will be lost.',
      confirmLabel: 'Discard',
      cancelLabel: 'Keep editing',
      variant: 'danger',
      plain: true,
    });
    if (ok) finish();
  };

  return (
    <PhoneTodoFrame
      title="New to-do"
      description="Only you see your to-dos."
      leave="close"
      onLeave={() => void leave()}
      typing={typing}
      onTyping={setTyping}
      footer={<Button type="submit" form="todo-form" size="lg" className="w-full font-display" isLoading={isBusy}>Add to-do</Button>}
    >
      <form id="todo-form" noValidate aria-busy={isBusy} onSubmit={handleSubmit} className="flex flex-col gap-3">
        <PhoneFormGroup>
          <PhoneTodoText value={text} onChange={changeText} error={error} disabled={isBusy} />
        </PhoneFormGroup>
        <PhoneTodoFields
          due={form.dueDate}
          onDue={form.setDueDate}
          late={form.dueOverdue}
          priority={form.priority}
          onPriority={form.setPriority}
          tags={form.tags}
          tagIds={form.tagIds}
          onTags={form.setTagIds}
          canCreateLabels={form.canCreateLabels}
          disabled={isBusy}
        />
        <p className="px-1 t-meta text-text-muted">Only you see your to-dos.</p>
      </form>
    </PhoneTodoFrame>
  );
};
