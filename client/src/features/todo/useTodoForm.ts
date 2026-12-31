import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { haptic } from '../../lib/haptics';
import { clearKept, readKept, writeKept } from '../../lib/keptForm';
import { useAuth } from '../../context/AuthContext';
import { useTagsQuery } from '../tags/hook';
import { useCreateTodoMutation, useUpdateTodoMutation, useDeleteTodoMutation } from './hook';
import type { Todo, TodoPriority } from '../../api/todos';

export const TODO_MAX_LENGTH = 200;
export const TODO_COUNT_FROM = 150;

interface KeptTodo {
  text?: string;
  priority?: TodoPriority;
  dueDate?: string | null;
  tagIds?: string[];
}

interface UseTodoFormOptions {
  todo?: Todo;
  defaultDueDate?: Date;
  onClose: () => void;
}

/** What is typed in a to-do form, kept while it is new, and how it is saved. */
export const useTodoForm = ({ todo, defaultDueDate, onClose }: UseTodoFormOptions) => {
  const isEdit = !!todo;
  const { user } = useAuth();
  const keptKey = `todo:${user?.id ?? 'anon'}`;
  const [kept] = useState(() => (todo ? null : readKept<KeptTodo>(keptKey)));
  const [text, setText] = useState(todo?.text ?? kept?.text ?? '');
  const [dueDate, setDueDate] = useState<Date | null>(todo?.dueDate ? new Date(todo.dueDate) : defaultDueDate ?? (kept?.dueDate ? new Date(kept.dueDate) : null));
  const [priority, setPriority] = useState<TodoPriority>(todo?.priority ?? kept?.priority ?? 'medium');
  const [completed, setCompleted] = useState(todo?.completed ?? false);
  const [tagIds, setTagIds] = useState<string[]>(todo?.tags?.map((tag) => tag.id) ?? kept?.tagIds ?? []);
  const { data: tags = [] } = useTagsQuery();
  const [error, setError] = useState<string | null>(null);

  const createMut = useCreateTodoMutation();
  const updateMut = useUpdateTodoMutation();
  const deleteMut = useDeleteTodoMutation();
  const isBusy = createMut.isPending || updateMut.isPending;

  const finish = () => {
    clearKept(keptKey);
    onClose();
  };

  useEffect(() => {
    if (isEdit) return undefined;
    const timer = setTimeout(() => {
      if (text.trim()) writeKept(keptKey, { text, priority, dueDate: dueDate ? dueDate.toISOString() : null, tagIds });
      else clearKept(keptKey);
    }, 400);
    return () => clearTimeout(timer);
  }, [isEdit, keptKey, text, priority, dueDate, tagIds]);

  useEffect(() => {
    if (!kept?.text) return;
    toast.info('Brought back what you were typing.', {
      action: {
        label: 'Start over',
        onClick: () => {
          clearKept(keptKey);
          setText('');
          setDueDate(null);
          setPriority('medium');
          setTagIds([]);
        },
      },
    });
  }, [kept, keptKey]);

  const dueIso = dueDate?.toISOString() ?? null;
  const savedDue = todo?.dueDate ? new Date(todo.dueDate).toISOString() : null;
  const labelsChanged = tagIds.length !== (todo?.tags?.length ?? 0) || !!todo?.tags?.some((tag) => !tagIds.includes(tag.id));
  const isDirty = todo
    ? text.trim() !== todo.text || priority !== todo.priority || completed !== todo.completed || dueIso !== savedDue || labelsChanged
    : text.trim().length > 0 || (dueDate?.getTime() ?? null) !== (defaultDueDate?.getTime() ?? null);

  const handleDelete = () => {
    if (!todo) return;
    deleteMut.mutate(todo.id);
    finish();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Write what needs doing first.');
      haptic('error');
      return;
    }
    if (todo) {
      updateMut.mutate(
        { id: todo.id, payload: { text: trimmed, priority, completed, dueDate: dueIso, ...(labelsChanged ? { tagIds } : {}) } },
        { onSuccess: finish },
      );
    } else {
      createMut.mutate(
        { text: trimmed, priority, dueDate: dueIso ?? undefined, tagIds },
        { onSuccess: () => { haptic('success'); finish(); } },
      );
    }
  };

  const dueOverdue = !!dueDate && dueDate < new Date() && !completed;

  return {
    isEdit, text, dueDate, setDueDate, priority, setPriority, completed, setCompleted, tagIds, setTagIds, tags,
    changeText: (next: string) => { setText(next); if (error) setError(null); },
    canCreateLabels: user?.role === 'ADMIN' || user?.role === 'PC',
    error, isBusy, isDirty, dueOverdue, finish, handleDelete, handleSubmit,
  };
};

export type TodoForm = ReturnType<typeof useTodoForm>;
