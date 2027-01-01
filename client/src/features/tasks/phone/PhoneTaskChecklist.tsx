import type { TaskChecklist } from '../../../api/taskChecklist';
import { useDeleteTaskChecklistMutation } from '../hook';
import { TaskChecklistItemRow } from '../TaskChecklistItemRow';
import { PhoneChecklist } from './PhoneChecklist';

interface PhoneTaskChecklistProps {
  checklist: TaskChecklist;
  taskId: string;
  /** May reopen a finished item. */
  isAdmin: boolean;
  canDelete: boolean;
  currentUserId?: string;
  workerIds: string[];
}

export const PhoneTaskChecklist = ({ checklist, taskId, isAdmin, canDelete, currentUserId, workerIds }: PhoneTaskChecklistProps) => {
  const remove = useDeleteTaskChecklistMutation(taskId);
  return (
    <PhoneChecklist
      title={checklist.title}
      items={checklist.items}
      canWork={({ assigneeId }) => isAdmin || (!!currentUserId && (assigneeId ? assigneeId === currentUserId : workerIds.includes(currentUserId)))}
      onDelete={canDelete ? () => remove.mutate(checklist.id) : undefined}
      isDeleting={remove.isPending}
      renderItem={(item, canWork) => <TaskChecklistItemRow key={item.id} asRow item={item} taskId={taskId} isAdmin={isAdmin} canWork={canWork} />}
    />
  );
};
