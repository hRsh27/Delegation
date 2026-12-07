import { activateOnKey } from '../../components/dataTable';
import { WORK_CARD_CLASS, WORK_GRID_CLASS } from '../../components/workCard';
import { cn } from '@/lib/utils';
import { todoStatusOf } from './todoStatus';
import { TodoCheck, TodoFacts, TodoMeta, TodoRowActions, TodoTitle } from './TodoParts';
import type { TodoActions, TodoBodyProps } from './todoActions';
import type { Todo } from '../../api/todos';

const TodoCard = ({ todo, actions }: { todo: Todo; actions: TodoActions }) => (
  <div
    role="button"
    tabIndex={0}
    onClick={() => actions.onEdit(todo)}
    onKeyDown={activateOnKey(() => actions.onEdit(todo))}
    aria-label={`Edit "${todo.text}"`}
    className={cn(WORK_CARD_CLASS, 'group')}
  >
    <div className="flex items-center justify-between gap-2">
      <TodoCheck todo={todo} onToggle={actions.onToggle} className="-mx-2.5 -my-2" />
      <TodoRowActions todo={todo} actions={actions} className="-my-1" />
    </div>
    <TodoTitle todo={todo} card />
    <TodoFacts todo={todo} />
    <TodoMeta todo={todo} status={todoStatusOf(todo)} className="mt-auto" />
  </div>
);

export const TodoCardsBody = ({ todos, actions }: TodoBodyProps) => (
  <ul className={WORK_GRID_CLASS}>
    {todos.map((todo) => (
      <li key={todo.id}>
        <TodoCard todo={todo} actions={actions} />
      </li>
    ))}
  </ul>
);
