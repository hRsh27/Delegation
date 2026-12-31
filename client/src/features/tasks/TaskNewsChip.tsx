import { RotateCcw, Sparkles } from 'lucide-react';
import { IconChip } from '../../components/iconChip';
import { useSharedNow } from '../../lib/useSharedNow';
import type { Task } from '../../api/task';
import { taskNewsOf } from './taskNews';

interface TaskNewsChipProps {
  task: Task;
  /** Said when the delegation is neither revised nor from today, such as one just given to this person. */
  otherwise?: string | null;
  className?: string;
}

export const TaskNewsChip = ({ task, otherwise, className }: TaskNewsChipProps) => {
  const news = taskNewsOf(task, useSharedNow());
  if (news === 'revised') return <IconChip icon={RotateCcw} tone="bg-alert" label="Revised by raiser" title={task.raiserComplaint ?? undefined} className={className} />;
  const label = news === 'new' ? 'New task' : otherwise;
  return label ? <IconChip icon={Sparkles} tone="bg-success-strong" label={label} className={className} /> : null;
};
