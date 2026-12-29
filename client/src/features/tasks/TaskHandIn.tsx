import { HandInNote } from '../../components/detailLines';
import { handInOf } from './taskStatusModel';
import type { Task } from '../../api/task';

interface TaskHandInProps {
  task: Task;
  nameOf: (id: string | null | undefined) => string | undefined;
}

export const TaskHandIn = ({ task, nameOf }: TaskHandInProps) => {
  const handIn = handInOf(task);
  if (!handIn) return null;
  const by = handIn.changedByUser ? nameOf(handIn.changedByUser.id) ?? handIn.changedByUser.firstName : null;
  const askedEarlier = task.status === 'pending_approval' && !task.hodApprovedAt ? task.verificationNote : null;
  return <HandInNote by={by} at={handIn.createdAt} note={handIn.remark} askedEarlier={askedEarlier} />;
};
