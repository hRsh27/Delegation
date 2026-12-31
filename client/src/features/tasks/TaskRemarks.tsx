import { RemarkComposer, RemarksSection } from '../../components/remarks';
import type { Task } from '../../api/task';
import { useAddTaskRemarkMutation } from './hook';

/** Remarks on a delegation. Once it is approved they are only read. */
export const TaskRemarks = ({ task }: { task: Task }) => {
  const add = useAddTaskRemarkMutation(task.id);
  if (task.status === 'draft') return null;
  return (
    <RemarksSection
      remarks={(task.comments ?? []).filter((c) => c.body).map((c) => ({ id: c.id, name: c.author?.firstName ?? 'Someone', at: c.createdAt, text: c.body }))}
      composer={task.status === 'done' ? undefined : <RemarkComposer isSending={add.isPending} onSend={add.mutateAsync} />}
    />
  );
};
