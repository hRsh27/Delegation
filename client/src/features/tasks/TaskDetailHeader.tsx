import { History, Repeat, Trash2 } from 'lucide-react';
import { DetailHeader } from '../../components/detailHeader';
import { taskCode } from './taskDisplay';
import { TaskStatusChip } from './TaskStatusChip';
import type { Task } from '../../api/task';

interface TaskDetailHeaderProps {
  task: Task;
  raisedBy?: string;
  onShowActivity: () => void;
  onEdit?: () => void;
  editing?: boolean;
  onDelete?: () => void;
  isDeleting?: boolean;
  onStopRepeat?: () => void;
}

export const TaskDetailHeader = ({ task, raisedBy, onShowActivity, onEdit, editing, onDelete, isDeleting, onStopRepeat }: TaskDetailHeaderProps) => (
  <DetailHeader
    title={task.title}
    description={raisedBy ? `Raised by ${raisedBy}` : 'Delegation details'}
    noun="delegation"
    code={taskCode(task.id)}
    status={<TaskStatusChip status={task.status} declined={!!task.declinedAt} />}
    editing={editing}
    onEdit={onEdit}
    isBusy={isDeleting}
    menu={[
      { label: 'Activity and change log', icon: History, onClick: onShowActivity },
      ...(onStopRepeat ? [{ label: 'Stop the repeat', icon: Repeat, onClick: onStopRepeat }] : []),
      ...(onDelete ? [{ label: 'Delete delegation', icon: Trash2, variant: 'destructive' as const, separatorBefore: true, onClick: onDelete }] : []),
    ]}
  />
);
