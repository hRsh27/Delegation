import type { TaskDayGroup } from './taskDayGroups';

interface TaskDayHeadingProps {
  group: TaskDayGroup;
  /** The rest of this day is still to load, so its number is not known yet. */
  partial: boolean;
}

/** The day a group of delegations was created or is due, and how many there are. */
export const TaskDayHeading = ({ group, partial }: TaskDayHeadingProps) => (
  <span className="inline-flex items-baseline gap-2 whitespace-nowrap">
    <span className="t-card font-display font-semibold text-text">{group.label}</span>
    {group.date && <span className="t-meta font-medium text-text-muted">{group.date}</span>}
    {!partial && <span className="t-meta font-semibold tabular-nums text-text-muted">{group.tasks.length}</span>}
  </span>
);
