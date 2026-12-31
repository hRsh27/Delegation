import type { ReactNode } from 'react';
import { PriorityChip } from '../../../components/priorityChip';
import { TagChip } from '../../../components/tagChip';
import { formatDayTime } from '../../../lib/dateFormat';
import type { Task } from '../../../api/task';
import { taskAssigneeIds } from '../cardFields';
import { PRIORITY_MAP } from '../taskDisplay';

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-h-11 items-center justify-between gap-4 border-b border-border/50 py-2 pr-4 last:border-b-0">
    <dt className="shrink-0 text-sm text-text-muted">{label}</dt>
    <dd className="flex min-w-0 flex-wrap justify-end gap-x-2 gap-y-1.5 text-right text-sm font-medium break-words text-text">{children}</dd>
  </div>
);

interface PhoneTaskFactsProps {
  task: Task;
  departmentName?: string;
  currentUserId?: string;
  nameOf: (id: string | null | undefined) => string | undefined;
}

export const PhoneTaskFacts = ({ task, departmentName, currentUserId, nameOf }: PhoneTaskFactsProps) => {
  const people = taskAssigneeIds(task);
  return (
    <dl>
      {people.length > 0 && <Fact label="Assigned to">{people.map((id) => (id === currentUserId ? 'You' : nameOf(id) ?? 'Someone')).join(', ')}</Fact>}
      {task.dueDate && <Fact label="Due">{formatDayTime(new Date(task.dueDate))}</Fact>}
      <Fact label="Priority"><PriorityChip meta={PRIORITY_MAP[task.priority]} /></Fact>
      <Fact label="Given by">{task.userId === currentUserId ? 'You' : nameOf(task.userId) ?? 'Someone'}</Fact>
      {departmentName && <Fact label="Team">{departmentName}</Fact>}
      {!!task.reviewers?.length && <Fact label="Reviewers">{task.reviewers.map((r) => `${r.firstName}${r.lastName ? ` ${r.lastName}` : ''}`).join(', ')}</Fact>}
      {!!task.tags?.length && <Fact label="Labels">{task.tags.map((tag) => <TagChip key={tag.id} tag={tag} />)}</Fact>}
    </dl>
  );
};
