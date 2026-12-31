import { useRef, useState } from 'react';
import { Check, RotateCcw, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, IconChip } from '../../../components';
import { DETAIL_ICON_BUTTON_CLASS } from '../../../components/detailLayout';
import { useAuth } from '../../../context/AuthContext';
import { PhoneFormGroup } from '../../tasks/phone/form/PhoneFormRow';
import { useTagsQuery } from '../../tags/hook';
import { useDeleteTodoMutation, useUpdateTodoMutation } from '../hook';
import { addedLabel } from '../todoDate';
import { isOverdueTodo } from '../todoQuickFilters';
import { PhoneTodoFields, PhoneTodoText } from './PhoneTodoFields';
import { PhoneTodoFrame } from './PhoneTodoFrame';
import { useCompleteTodo } from './useCompleteTodo';
import type { Todo } from '../../../api/todos';

interface PhoneTodoDetailProps {
  todo: Todo;
  onClose: () => void;
}

/** One to-do as a full page. Every change saves by itself, so there is no Save button. */
export const PhoneTodoDetail = ({ todo, onClose }: PhoneTodoDetailProps) => {
  const { user } = useAuth();
  const { data: known = [] } = useTagsQuery();
  const { mutate: update } = useUpdateTodoMutation();
  const { mutate: remove } = useDeleteTodoMutation();
  const complete = useCompleteTodo();
  const [text, setText] = useState(todo.text);
  const [error, setError] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [tagIds, setTagIds] = useState(() => todo.tags?.map((tag) => tag.id) ?? []);
  const savedText = useRef(todo.text);
  const tags = [...known, ...(todo.tags ?? []).filter((tag) => !known.some((k) => k.id === tag.id))];

  /** The new words, when there are any to save. */
  const takeText = () => {
    const next = text.trim();
    if (!next || next === savedText.current) return {};
    savedText.current = next;
    return { text: next };
  };

  const saveText = () => {
    if (!text.trim()) {
      setText(savedText.current);
      setError("A to-do can't be empty.");
      return;
    }
    const before = savedText.current;
    const changed = takeText();
    if (changed.text) update({ id: todo.id, payload: changed }, { onError: () => { savedText.current = before; } });
  };

  // Going back does not always take the focus off the field first.
  const leave = () => {
    if (text.trim()) saveText();
    onClose();
  };

  return (
    <PhoneTodoFrame
      title="To-do"
      description="Changes save by themselves."
      leave="back"
      onLeave={leave}
      typing={typing}
      onTyping={setTyping}
      action={(
        <button type="button" aria-label="Delete this to-do" onClick={() => { remove(todo.id); onClose(); }} className={DETAIL_ICON_BUTTON_CLASS}>
          <Trash2 size={18} aria-hidden="true" />
        </button>
      )}
      footer={typing ? undefined : (
        <Button size="lg" variant={todo.completed ? 'outline' : 'primary'} className="w-full font-display" onClick={() => { complete(todo, takeText()); onClose(); }}>
          {todo.completed ? <RotateCcw aria-hidden="true" /> : <Check aria-hidden="true" />}
          {todo.completed ? 'Put back on my list' : 'Mark done'}
        </Button>
      )}
    >
      <PhoneFormGroup>
        <div className={cn(todo.completed && '[&_textarea]:text-text-muted')}>
          {todo.completed && <IconChip icon={Check} tone="bg-success-strong" label="Done" className="mt-2.5 -mb-2" />}
          <PhoneTodoText value={text} onChange={(next) => { setText(next); setError(null); }} onBlur={saveText} error={error} />
        </div>
      </PhoneFormGroup>
      <PhoneTodoFields
        due={todo.dueDate ? new Date(todo.dueDate) : null}
        onDue={(due) => update({ id: todo.id, payload: { dueDate: due ? due.toISOString() : null } })}
        late={isOverdueTodo(todo)}
        priority={todo.priority}
        onPriority={(priority) => { if (priority !== todo.priority) update({ id: todo.id, payload: { priority } }); }}
        tags={tags}
        tagIds={tagIds}
        onTags={(ids) => { setTagIds(ids); update({ id: todo.id, payload: { tagIds: ids } }); }}
        canCreateLabels={user?.role === 'ADMIN' || user?.role === 'PC'}
      />
      <p className="px-1 t-meta text-text-muted">{addedLabel(todo.createdAt)}. Only you see your to-dos.</p>
    </PhoneTodoFrame>
  );
};
