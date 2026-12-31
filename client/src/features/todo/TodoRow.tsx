import { Check, Trash2 } from 'lucide-react';
import { SmoothRows } from '../../components';
import { SwipeRow } from '../../components/swipeRow/SwipeRow';
import { TodoCard } from './TodoCard';
import type { TodoBodyProps } from './todoActions';
import type { Todo } from '../../api/todos';

const idOf = (todo: Todo) => todo.id;

/** Rows open as they arrive and close as they leave, so a ticked one is seen moving to the other list. */
export const TodoListBody = ({ todos, actions }: TodoBodyProps) => (
  <SmoothRows items={todos} rowKey={idOf} className="-mb-2 flex flex-col">
    {(todo) => (
      <div className="pb-2">
        <SwipeRow
          right={{ label: todo.completed ? 'Not done' : 'Done', icon: <Check size={16} aria-hidden />, tone: 'success', onTrigger: () => actions.onComplete(todo) }}
          left={{ label: 'Delete', icon: <Trash2 size={16} aria-hidden />, tone: 'danger', onTrigger: () => actions.onDelete(todo) }}
        >
          <TodoCard row todo={todo} actions={actions} />
        </SwipeRow>
      </div>
    )}
  </SmoothRows>
);
