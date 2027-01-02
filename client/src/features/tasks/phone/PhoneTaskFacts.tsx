import { PriorityChip } from '../../../components/priorityChip';
import { TagChip } from '../../../components/tagChip';
import { formatDayTime } from '../../../lib/dateFormat';
import type { Task } from '../../../api/task';
import { createdOn, taskAssigneeIds } from '../cardFields';
import { PRIORITY_MAP } from '../taskDisplay';
import { PhoneFact } from './PhoneFact';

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
      {people.length > 0 && <PhoneFact label="Assigned to">{people.map((id) => (id === currentUserId ? 'You' : nameOf(id) ?? 'Someone')).join(', ')}</PhoneFact>}
      {task.dueDate && <PhoneFact label="Due">{formatDayTime(new Date(task.dueDate))}</PhoneFact>}
      <PhoneFact label="Priority"><PriorityChip meta={PRIORITY_MAP[task.priority]} /></PhoneFact>
      <PhoneFact label="Given by">{task.userId === currentUserId ? 'You' : nameOf(task.userId) ?? 'Someone'}</PhoneFact>
      <PhoneFact label="Created on">{createdOn(task)}</PhoneFact>
      {departmentName && <PhoneFact label="Team">{departmentName}</PhoneFact>}
      {!!task.reviewers?.length && <PhoneFact label="Reviewers">{task.reviewers.map((r) => `${r.firstName}${r.lastName ? ` ${r.lastName}` : ''}`).join(', ')}</PhoneFact>}
      {!!task.tags?.length && <PhoneFact label="Labels">{task.tags.map((tag) => <TagChip key={tag.id} tag={tag} />)}</PhoneFact>}
    </dl>
  );
};
