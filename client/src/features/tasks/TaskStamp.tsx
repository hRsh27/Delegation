import { WORK_CODE_CLASS } from '../../components/workCard';
import { createdOn } from './cardFields';
import { taskCode } from './taskDisplay';
import type { Task } from '../../api/task';

/** The first line of a card: which delegation it is and when it was created. */
export const TaskStamp = ({ task }: { task: Task }) => (
  <span className="flex min-w-0 items-center gap-2">
    <span className={WORK_CODE_CLASS}>{taskCode(task.id)}</span>
    <span className="min-w-0 truncate t-meta font-medium tabular-nums text-text-light">Created {createdOn(task)}</span>
  </span>
);
