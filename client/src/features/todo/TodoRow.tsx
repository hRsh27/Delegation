import { Check, Trash2 } from 'lucide-react';
import { SwipeRow } from '../../components/swipeRow/SwipeRow';
import { activateOnKey } from '../../components/dataTable';
import { WORK_CARD_CLASS } from '../../components/workCard';
import { cn } from '@/lib/utils';
import { todoStatusOf } from './todoStatus';
import { TodoCheck, TodoFacts, TodoMeta, TodoRowActions, TodoTitle } from './TodoParts';
import type { TodoActions, TodoBodyProps } from './todoActions';
import type { Todo } from '../../api/todos';

interface TodoRowProps {
  todo: Todo;
  index: number;
  actions: TodoActions;
}

const TodoRow = ({ todo, index, actions }: TodoRowProps) => (
  <SwipeRow
    right={{ label: todo.completed ? 'Not done' : 'Done', icon: <Check size={16} aria-hidden />, tone: 'success', onTrigger: () => actions.onComplete(todo) }}
    left={{ label: 'Delete', icon: <Trash2 size={16} aria-hidden />, tone: 'danger', onTrigger: () => actions.onDelete(todo) }}
  >
    <div
      role="button"
      tabIndex={0}
      onClick={() => actions.onEdit(todo)}
      onKeyDown={activateOnKey(() => actions.onEdit(todo))}
      aria-label={`Edit "${todo.text}"`}
      className={cn(
        WORK_CARD_CLASS,
        'group flex-row items-start animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none',
      )}
      style={{ animationFillMode: 'backwards', animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      <TodoCheck todo={todo} onToggle={actions.onToggle} className="-mx-2 -my-2.5" />
      <div className="flex flex-1 min-w-0 flex-col gap-1.5">
        <TodoTitle todo={todo} card />
        <TodoFacts todo={todo} />
        <TodoMeta todo={todo} status={todoStatusOf(todo)} />
      </div>
      <TodoRowActions todo={todo} actions={actions} className="-my-1" />
    </div>
  </SwipeRow>
);

export const TodoListBody = ({ todos, actions }: TodoBodyProps) => (
  <div className="flex flex-col gap-2">
    {todos.map((todo, i) => <TodoRow key={todo.id} todo={todo} index={i} actions={actions} />)}
  </div>
);
