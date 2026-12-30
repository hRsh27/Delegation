import { DetailStatusLine } from '../../components/detailLines';
import { useNow } from '../../lib/useNow';
import { waitingLine } from './taskStatusModel';
import type { Task } from '../../api/task';

interface TaskStatusLineProps {
  task: Task;
  nameOf: (id: string | null | undefined) => string | undefined;
  departmentName?: string;
}

/** Who has it now, in one line. The due date is in the details below, so it is only repeated here once it is late. */
export const TaskStatusLine = ({ task, nameOf, departmentName }: TaskStatusLineProps) => {
  const { who, due } = waitingLine(task, useNow(), nameOf, departmentName);
  return <DetailStatusLine who={who} late={due?.overdue ? due.text : null} />;
};
