import { Check, CircleDot, Clock, Eye, CheckCircle2, PauseCircle, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDayMonthYear, formatDayTime } from '../../lib/dateFormat';
import { STATUS_LABEL } from './taskDisplay';
import { handInOf } from './taskStatusModel';
import type { Task } from '../../api/task';

type NameOf = (id: string | null | undefined) => string | undefined;

interface Step {
  key: Task['status'];
  label: string;
  icon: LucideIcon;
  current: boolean;
  at: Date | null;
  by?: string;
  note?: string | null;
}

const STATUS_ORDER: Task['status'][] = ['todo', 'in_progress', 'pending_approval', 'done'];

const STEP_ICON: Record<Task['status'], LucideIcon> = {
  draft: CircleDot,
  todo: CircleDot,
  in_progress: Clock,
  pending_approval: Eye,
  done: CheckCircle2,
  on_hold: PauseCircle,
};

/** The steps this delegation has been through. Steps still to come are left out: the status already says what is next. */
const stepsOf = (task: Task, nameOf: NameOf): Step[] => {
  const updates = task.statusUpdates ?? [];
  const latest = (status: Task['status']) => updates.find((u) => u.toStatus === status) ?? null;
  const authorOf = (update: ReturnType<typeof latest>) => (update?.changedByUser ? nameOf(update.changedByUser.id) ?? update.changedByUser.firstName : undefined);

  const hold = task.status === 'on_hold' ? latest('on_hold') : null;
  const last: Task['status'] = task.status === 'on_hold' ? (hold?.fromStatus === 'in_progress' ? 'in_progress' : 'todo') : task.status;

  const order = task.withinTeam ? STATUS_ORDER.filter((status) => status !== 'pending_approval') : STATUS_ORDER;
  const steps = order.slice(0, order.indexOf(last) + 1).map((status): Step => {
    const base = { key: status, label: STATUS_LABEL[status], icon: STEP_ICON[status], current: status === task.status && status !== 'done' };
    if (status === 'pending_approval') {
      const handIn = handInOf(task);
      return { ...base, at: handIn ? new Date(handIn.createdAt) : null, by: authorOf(handIn) };
    }
    const arrival = latest(status);
    if (arrival) return { ...base, at: new Date(arrival.createdAt), by: authorOf(arrival), note: arrival.remark };
    if (status === 'todo') return { ...base, at: new Date(task.createdAt), by: nameOf(task.userId) };
    if (status === 'done' && task.verifiedAt) return { ...base, at: new Date(task.verifiedAt), by: nameOf(task.verifiedBy), note: task.verificationNote };
    return { ...base, at: null };
  });

  if (task.status === 'on_hold') {
    const since = hold ? new Date(hold.createdAt) : null;
    steps.push({
      key: 'on_hold',
      label: since ? `On hold since ${formatDayMonthYear(since)}` : STATUS_LABEL.on_hold,
      icon: PauseCircle,
      current: true,
      at: since,
      by: authorOf(hold),
      note: hold?.remark,
    });
  }
  return steps;
};

export const TaskProgress = ({ task, nameOf }: { task: Task; nameOf: NameOf }) => {
  const steps = stepsOf(task, nameOf);
  if (!steps.length) return null;
  return (
    <section aria-label="Progress" className="flex flex-col gap-2">
      <h3 className="t-card font-display font-bold text-text">Progress</h3>
      <ol className="flex flex-col">
        {steps.map(({ key, label, icon: Icon, current, at, by, note }, index) => {
          const isLast = index === steps.length - 1;
          return (
            <li key={key} aria-current={current ? 'step' : undefined} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  aria-hidden="true"
                  className={cn('flex size-6 shrink-0 items-center justify-center rounded-full text-white', current ? 'bg-primary-800 dark:bg-primary-500' : 'bg-success-strong')}
                >
                  {current ? <Icon className="size-3.5" /> : <Check className="size-3.5" />}
                </span>
                {!isLast && <span className="my-1 min-h-3 w-0.5 flex-1 rounded-full bg-border" aria-hidden="true" />}
              </div>
              <div className={cn('flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5', !isLast && 'pb-3')}>
                <p className="flex flex-wrap items-baseline justify-between gap-x-3 t-meta">
                  <span className="font-display font-semibold text-text">{label}</span>
                  <span className="tabular-nums text-text-muted">{[by, at && formatDayTime(at)].filter(Boolean).join(', ')}</span>
                </p>
                {note && <p className="t-meta leading-relaxed whitespace-pre-wrap break-words text-text-secondary">{note}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
};
