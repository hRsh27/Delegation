import { useCallback } from 'react';
import { toast } from 'sonner';
import { useUpdateTodoMutation } from '../hook';
import type { Todo, UpdateTodoPayload } from '../../../api/todos';

const UNDO_MS = 6000;

/** Ticks a to-do off, or puts it back, with an Undo. `alongside` is saved in the same go. */
export const useCompleteTodo = () => {
  const { mutate } = useUpdateTodoMutation();
  return useCallback((todo: Todo, alongside: UpdateTodoPayload = {}) => {
    const completed = !todo.completed;
    mutate({ id: todo.id, payload: { ...alongside, completed } });
    toast.success(completed ? 'Marked done' : 'Back on your list', {
      id: `todo-done-${todo.id}`,
      duration: UNDO_MS,
      action: { label: 'Undo', onClick: () => mutate({ id: todo.id, payload: { completed: !completed } }) },
    });
  }, [mutate]);
};
