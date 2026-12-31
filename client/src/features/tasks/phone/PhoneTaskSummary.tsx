import { cn } from '@/lib/utils';
import type { Task } from '../../../api/task';
import { useNow } from '../../../lib/useNow';
import { TicketDescription } from '../../tickets/detail/TicketDescription';
import { PhoneAvatar } from './PhoneAvatar';
import { PhoneStatusButton } from './PhoneStatusButton';
import { phoneDue, phonePeople, phoneStatusOf } from './phoneTaskDisplay';

const STEPS = ['To do', 'In progress', 'Approval', 'Done'];
const STEP_AT: Record<Task['status'], number> = { draft: -1, todo: 0, in_progress: 1, on_hold: 1, pending_approval: 2, done: 3 };
const MAX_FACES = 3;

interface PhoneTaskSummaryProps {
  task: Task;
  currentUserId?: string;
  needsMyDecision: boolean;
  frontLine: boolean;
  nameOf: (id: string | null | undefined) => string | undefined;
  onMove?: (status: Task['status']) => void;
}

/** The first thing on a delegation: where it is, what it is, who has it and when it is due. */
export const PhoneTaskSummary = ({ task, currentUserId, needsMyDecision, frontLine, nameOf, onMove }: PhoneTaskSummaryProps) => {
  const due = phoneDue(task, useNow());
  const people = phonePeople(task, currentUserId, nameOf);
  const at = STEP_AT[task.status];
  return (
    <section aria-label="Summary" className="flex flex-col gap-3 bg-surface px-4 pt-1 pb-4">
      <div className="flex flex-col gap-1.5">
        <PhoneStatusButton task={task} status={phoneStatusOf(task, needsMyDecision)} frontLine={frontLine} onMove={onMove} />
        <h2 className="t-title font-display font-bold break-words text-text select-text">{task.title}</h2>
        {task.description?.trim() && <TicketDescription description={task.description} />}
      </div>

      <div className="flex items-center gap-2 text-sm">
        <span className="flex shrink-0 -space-x-2">
          {people.names.length
            ? people.names.slice(0, MAX_FACES).map((name, i) => <PhoneAvatar key={`${name}-${i}`} name={name} size="sm" />)
            : <PhoneAvatar size="sm" />}
        </span>
        <span className="min-w-0 flex-1 truncate text-text-secondary">{people.label}</span>
        <span className={cn('shrink-0 font-semibold tabular-nums', due.late ? 'text-alert dark:text-danger' : 'text-text')}>{due.text}</span>
      </div>

      {at >= 0 && !task.declinedAt && (
        <ol aria-label="Steps" className="grid grid-cols-4 gap-1">
          {STEPS.map((step, i) => (
            <li key={step} aria-current={i === at ? 'step' : undefined} className="flex min-w-0 flex-col gap-1.5">
              <span className={cn('h-1 rounded-full', i <= at ? 'bg-primary-600' : 'bg-border')} aria-hidden="true" />
              <span className={cn('truncate text-xs', i === at ? 'font-semibold text-text' : 'text-text-light')}>{step}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};
