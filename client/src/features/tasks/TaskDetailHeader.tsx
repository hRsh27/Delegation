import { Check, History, Repeat, Trash2 } from 'lucide-react';
import { DetailHeader } from '../../components/detailHeader';
import type { DropdownAction } from '../../components/dropdown';
import { useIsPhone } from '../../lib/useMediaQuery';
import { PhoneFormHeader } from './phone/form/PhoneFormHeader';
import { PhoneTaskHeader, PhoneTaskMenu } from './phone/PhoneTaskHeader';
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
  /** The rest is for the phone's edit page. */
  typing?: boolean;
  saveLabel?: string | null;
  onLeave: () => void;
}

export const TaskDetailHeader = ({ task, raisedBy, onShowActivity, onEdit, editing, onDelete, isDeleting, onStopRepeat, typing, saveLabel, onLeave }: TaskDetailHeaderProps) => {
  const isPhone = useIsPhone();
  const description = raisedBy ? `Raised by ${raisedBy}` : 'Delegation details';
  const menu: DropdownAction[] = [
    { label: 'Activity and change log', icon: History, onClick: onShowActivity },
    ...(onStopRepeat ? [{ label: 'Stop the repeat', icon: Repeat, onClick: onStopRepeat }] : []),
    ...(onDelete ? [{ label: 'Delete delegation', icon: Trash2, variant: 'destructive' as const, separatorBefore: true, onClick: onDelete }] : []),
  ];
  if (isPhone && editing) {
    return (
      <PhoneFormHeader title={task.status === 'draft' ? 'Edit draft' : 'Edit delegation'} description={description} leave="back" onLeave={onLeave} typing={typing}>
        {saveLabel && (
          <span role="status" className="flex items-center gap-1.5 px-2.5 t-meta text-text-muted">
            {saveLabel === 'Saved' && <Check className="size-3.5 text-success" aria-hidden="true" />}
            {saveLabel}
          </span>
        )}
        {task.status === 'draft' && <PhoneTaskMenu menu={menu} isBusy={isDeleting} />}
      </PhoneFormHeader>
    );
  }
  if (isPhone) return <PhoneTaskHeader title={task.title} description={description} menu={menu} onEdit={onEdit} isBusy={isDeleting} />;
  return (
    <DetailHeader
      title={task.title}
      description={description}
      noun="delegation"
      code={taskCode(task.id)}
      status={<TaskStatusChip status={task.status} declined={!!task.declinedAt} />}
      editing={editing}
      onEdit={onEdit}
      isBusy={isDeleting}
      menu={menu}
    />
  );
};
