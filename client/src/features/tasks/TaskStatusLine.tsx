import { AlertTriangle, Clock } from 'lucide-react';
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
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 t-meta font-display font-medium text-text-secondary">
      <span className="inline-flex min-w-0 items-center gap-1.5">
        <Clock className="size-4 shrink-0 text-text-light" aria-hidden="true" />
        <span className="break-words">{who}</span>
      </span>
      {due?.overdue && (
        <span className="inline-flex items-center gap-1.5 font-semibold text-danger">
          <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
          {due.text}
        </span>
      )}
    </p>
  );
};
