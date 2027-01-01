import { Building2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { PhoneListRow, PhoneListSection } from '../../tasks/phone/PhoneListRow';
import { RoundIcon } from '../../workPage/RecordDetail';
import { formatWaiting } from '../verificationModel';
import { boxText, isOverDay, type TeamBox } from './pcQueue';
import { SectionTitle } from './SectionTitle';
import { CARD_CLASS } from '@/components/card';

interface TeamBoxesProps {
  title: string;
  count: number;
  boxes: readonly TeamBox[];
  now: number;
  onOpen: (box: TeamBox) => void;
}

/** One box per team with finished tickets and delegations. */
export const TeamBoxes = ({ title, count, boxes, now, onOpen }: TeamBoxesProps) => {
  const isPhone = useIsPhone();
  const line = (box: TeamBox) => (
    <span>{boxText(box)} · <span className={cn(isOverDay({ since: box.oldest }, now) && 'font-semibold text-alert dark:text-danger')}>oldest {formatWaiting(box.oldest, now)}</span></span>
  );
  const icon = <RoundIcon icon={Building2} tone="bg-solid-muted" />;
  if (isPhone) {
    return (
      <PhoneListSection title={title} count={count}>
        {boxes.map((box) => <PhoneListRow key={box.teamId} id={box.teamId} title={box.team} avatar={icon} onOpen={() => onOpen(box)}>{line(box)}</PhoneListRow>)}
      </PhoneListSection>
    );
  }
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <SectionTitle title={title} count={count} />
      <ul className="grid gap-4 lg:grid-cols-2">
        {boxes.map((box) => (
          <li key={box.teamId} className="grid">
            <button
              type="button"
              onClick={() => onOpen(box)}
              className={cn(CARD_CLASS, 'flex min-w-0 cursor-pointer items-center gap-3 p-3 text-left outline-none transition-colors duration-150 ease-out pointer-fine:hover:bg-surface-hover/60 focus-visible:ring-2 focus-visible:ring-primary-500/40')}
            >
              {icon}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="t-card font-display font-semibold break-words text-text">{box.team}</span>
                <span className="t-meta text-text-muted">{line(box)}</span>
              </span>
              <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-text-light" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
