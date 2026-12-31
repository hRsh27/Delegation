import { HoldNote } from '../../components/remarks';
import { useNow } from '../../lib/useNow';
import type { Task } from '../../api/task';
import { holdOf, waitingLine } from './taskStatusModel';

interface TaskHoldNoteProps {
  task: Task;
  nameOf: (id: string | null | undefined) => string | undefined;
}

export const TaskHoldNote = ({ task, nameOf }: TaskHoldNoteProps) => {
  const { due } = waitingLine(task, useNow(), nameOf);
  const hold = holdOf(task);
  // Until the whole delegation is here, the list already knows the reason.
  return <HoldNote since={hold?.createdAt} by={hold?.changedByUser?.firstName} reason={hold?.remark ?? task.holdReason} late={due?.overdue ? due.text : null} />;
};
