import { cn } from '@/lib/utils';
import { IconChip } from '../../../components';
import { PhoneListRow } from '../../tasks/phone/PhoneListRow';
import { RoundIcon } from '../../workPage/RecordDetail';
import { WORK_KIND } from '../../workPage/workKinds';
import { VeryCriticalChip } from '../../checklist/instance/VeryCriticalChip';
import { groupStatus, type ChecklistGroup } from '../review/checklistGroups';
import { groupSentText } from '../review/groupSentText';
import { CARD_CLASS } from '@/components/card';

interface ChecklistProps {
  group: ChecklistGroup;
  onOpen: (group: ChecklistGroup) => void;
}

const Figure = ({ label, value, tone }: { label: string; value: number; tone?: string }) => (
  <span className="flex flex-1 flex-col">
    <span className={cn('t-section font-display font-bold tabular-nums', value > 0 ? tone : 'text-text-light')}>{value}</span>
    <span className="t-meta text-text-muted">{label}</span>
  </span>
);

/** One checklist with what waits and how its last responses went. */
export const ChecklistCard = ({ group, now, onOpen }: ChecklistProps & { now: number }) => {
  const { name, storeName, total, approved, sentBack } = group;
  return (
    <li className="grid min-w-0">
      <button
        type="button"
        onClick={() => onOpen(group)}
        className={cn(CARD_CLASS, 'flex min-w-0 cursor-pointer flex-col justify-between gap-3 p-4 text-left outline-none transition-colors duration-150 ease-out pointer-fine:hover:bg-surface-hover/60 focus-visible:ring-2 focus-visible:ring-primary-500/40')}
      >
        <span className="flex w-full min-w-0 items-center justify-between gap-3">
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="line-clamp-2 t-card font-display font-semibold break-words text-text">{name}</span>
            {group.isVeryCritical && <VeryCriticalChip className="w-fit" />}
            <span className="t-meta text-text-muted">{[storeName, groupSentText(group, now)].filter(Boolean).join(' · ')}</span>
          </span>
          <IconChip {...groupStatus(group)} className="shrink-0" />
        </span>
        <span className="flex w-full gap-3 border-t border-border/50 pt-3">
          <Figure label="Total" value={total} tone="text-text" />
          <Figure label="Approved" value={approved} tone="text-success" />
          <Figure label="Sent back" value={sentBack} tone="text-alert dark:text-danger" />
        </span>
      </button>
    </li>
  );
};

/** The same checklist as one line, for a phone. */
export const ChecklistLine = ({ group, onOpen }: ChecklistProps) => {
  const { key, name, storeName, runs, total, approved, sentBack } = group;
  const { icon, tone, label } = groupStatus(group);
  return (
    <PhoneListRow
      id={key}
      title={name}
      avatar={<RoundIcon icon={WORK_KIND.checklist.icon} tone={WORK_KIND.checklist.tone} />}
      onOpen={() => onOpen(group)}
      end={(
        <span className="flex shrink-0 items-center gap-1.5 text-sm font-display font-semibold tabular-nums text-text">
          <RoundIcon size="xs" icon={icon} tone={tone} />
          {runs.length > 0 && runs.length}
          <span className="sr-only">{runs.length > 0 ? 'waiting' : label}</span>
        </span>
      )}
    >
      <span>
        {group.isVeryCritical && <b className="font-semibold whitespace-nowrap text-alert dark:text-danger">Very critical · </b>}
        {[storeName, total > 0 && `${approved} of ${total} approved`].filter(Boolean).join(' · ')}
        {sentBack > 0 && <> · <b className="font-semibold whitespace-nowrap text-alert dark:text-danger">{sentBack} sent back</b></>}
      </span>
    </PhoneListRow>
  );
};
