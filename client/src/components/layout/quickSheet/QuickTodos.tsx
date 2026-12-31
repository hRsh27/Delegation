import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useTodosQuery, useUpdateTodoMutation } from '../../../features/todo/hook';
import { TodoQuickAdd } from '../../../features/todo/TodoQuickAdd';
import { DASHBOARD_QUERY_OPTIONS } from '../../../lib/dashboardQuery';
import { PhoneTodoRow } from '../../../features/todo/phone/PhoneTodoRow';
import { QuickList } from './QuickRow';
import { QUICK_MAX, byDueThenNewest, type PanelProps } from './quickShared';

export const QuickTodos = ({ now, onClose }: PanelProps) => {
  const query = useTodosQuery(true, DASHBOARD_QUERY_OPTIONS);
  const navigate = useNavigate();
  const update = useUpdateTodoMutation();
  const open = useMemo(
    () =>
      (query.data ?? [])
        .filter((t) => !t.completed)
        .map((t) => ({ todo: t, due: t.dueDate ? new Date(t.dueDate).getTime() : null, created: new Date(t.createdAt).getTime() }))
        .sort(byDueThenNewest),
    [query.data],
  );

  const shown = open.slice(0, QUICK_MAX).map(({ todo }) => todo);

  return (
    <div className="flex flex-col gap-1">
      <TodoQuickAdd />
      <QuickList
        pending={query.isPending}
        error={query.isError}
        onRetry={() => void query.refetch()}
        total={open.length}
        emptyTitle="Nothing left to do"
        flat
        emptyHint="Add something above when it comes up."
      >
        {shown.map((todo, i) => (
          <li key={todo.id}>
            <PhoneTodoRow
              todo={todo}
              now={new Date(now)}
              last={i === shown.length - 1}
              onOpen={() => { onClose(); void navigate('/todo', { viewTransition: true }); }}
              onComplete={() => update.mutate({ id: todo.id, payload: { completed: true } })}
            />
          </li>
        ))}
      </QuickList>
    </div>
  );
};
