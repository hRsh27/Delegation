import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dropdown, type DropdownAction } from '../../../components/dropdown';
import type { Task } from '../../../api/task';
import { taskMoves } from '../taskMoves';
import { STATUS_LABEL } from '../taskDisplay';
import type { PhoneStatus } from './phoneTaskDisplay';

const StatusLabel = ({ status }: { status: PhoneStatus }) => (
  <>
    <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full text-white', status.tone)} aria-hidden="true">
      <status.icon className="size-3" />
    </span>
    <span className="t-meta font-display font-semibold text-text">{status.label}</span>
  </>
);

/** The status at the top of a page. A tap lists where the work can go from here; with nowhere to go it is only read. */
export const PhoneStatusMenu = ({ status, items, plain }: { status: PhoneStatus; items: DropdownAction[]; plain?: boolean }) => {
  if (!items.some((item) => !item.disabled)) {
    return <p className="flex items-center gap-1.5"><StatusLabel status={status} /></p>;
  }
  return (
    <Dropdown
      plain={plain}
      title="Change status"
      items={items}
      trigger={(
        <button
          type="button"
          aria-label={`${status.label}. Change status`}
          className="relative flex h-7 w-fit cursor-pointer items-center gap-1.5 rounded-md outline-none after:absolute after:-inset-x-2 after:-inset-y-2 focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]"
        >
          <StatusLabel status={status} />
          <ChevronDown size={16} className="text-text-muted" aria-hidden="true" />
        </button>
      )}
    />
  );
};

interface PhoneStatusButtonProps {
  task: Task;
  status: PhoneStatus;
  frontLine: boolean;
  /** Without it the status is only read. */
  onMove?: (status: Task['status']) => void;
}

/** The status at the top of a delegation. A tap lists where it can go from here. */
export const PhoneStatusButton = ({ task, status, frontLine, onMove }: PhoneStatusButtonProps) => {
  const current = STATUS_LABEL[task.status];
  const items: DropdownAction[] = onMove && task.status !== 'draft'
    ? taskMoves(task, frontLine, (_task, to) => onMove(to))
      .filter((move) => !move.disabled || move.label === current)
      .map((move) => ({ ...move, heading: undefined, hint: move.label === current ? 'Now' : undefined }))
    : [];

  return <PhoneStatusMenu status={status} items={items} />;
};
