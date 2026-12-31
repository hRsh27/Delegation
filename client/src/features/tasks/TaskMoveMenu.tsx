import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dropdown } from '@/components/dropdown';
import { useAuth } from '../../context/AuthContext';
import { OWN_SCOPE_ROLES } from '../../api/auth';
import { taskMoves } from './taskMoves';
import { canMoveTask } from './taskPermissions';
import type { Task } from '../../api/task';

interface TaskMoveMenuProps {
  task: Task;
  onMove: (task: Task, status: Task['status']) => void;
  className?: string;
}

export const TaskMoveMenu = ({ task, onMove, className }: TaskMoveMenuProps) => {
  const { user } = useAuth();
  if (!canMoveTask(task, user)) return null;
  const frontLine = !!user && OWN_SCOPE_ROLES.includes(user.role);

  return (
    // The menu's own clicks must not open the row it sits in.
    <span className={cn('inline-flex shrink-0', className)} onClick={(e) => e.stopPropagation()}>
      <Dropdown
        title="Change status"
        items={taskMoves(task, frontLine, onMove)}
        trigger={(
          <button
            type="button"
            aria-label={`Change the status of ${task.title}`}
            title="Change status"
            className="flex items-center justify-center size-8 pointer-coarse:size-11 rounded-lg text-text-muted hover:text-text hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40 transition-colors duration-150 ease-out cursor-pointer outline-none"
          >
            <MoreHorizontal size={16} aria-hidden />
          </button>
        )}
      />
    </span>
  );
};
