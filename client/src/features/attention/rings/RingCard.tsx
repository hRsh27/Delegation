import { memo } from 'react';
import { cn } from '@/lib/utils';
import { PANEL_CLASS } from '../../../components/entityCard';
import type { FillRing, FillRingsPerson } from '../../../api/exceptions';
import { LevelAvatar } from '../AttentionParts';
import { dayMonthOf } from '../attentionDisplay';
import { StatusRing } from './StatusRing';
import { CADENCE_LABEL, RING_CADENCES, STATUS_LOOK, dueOf, statusOf, type RingTab } from './ringView';

interface RingCardProps {
  person: FillRingsPerson;
  tab: RingTab;
  onOpen: (userId: string) => void;
}

const CARD = 'flex h-full w-full cursor-pointer text-left outline-none transition-[border-color,scale] duration-150 ease-out hover:border-border-hover active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40';

const countOf = (ring: FillRing) => (dueOf(ring) > 0 ? `${ring.filled} of ${dueOf(ring)}` : 'None due');

const Name = ({ person }: { person: FillRingsPerson }) => (
  <span className="flex min-w-0 flex-1 flex-col">
    <span className="line-clamp-2 break-words leading-snug t-card font-display font-semibold text-text">{person.name}</span>
    {person.departmentName && <span className="line-clamp-1 t-meta text-text-muted">{person.departmentName}</span>}
  </span>
);

/** What is left to fill, by name: the most urgent one, and how many more. */
const waitingText = (ring: FillRing) => {
  const [first] = ring.waiting;
  if (!first) return ring.filled > 0 ? 'All filled' : 'Nothing due';
  const more = ring.waiting.length - 1;
  return `${first.name}, due ${dayMonthOf(first.dueOn)}${more > 0 ? `, and ${more} more` : ''}`;
};

/** One person: their four rings side by side in the full view, or one larger ring and what is left in a single tab. */
export const RingCard = memo(function RingCard({ person, tab, onOpen }: RingCardProps) {
  const open = () => onOpen(person.userId);
  if (tab === 'ALL') {
    return (
      <button type="button" onClick={open} className={cn(PANEL_CLASS, CARD, 'flex-col gap-3 p-3')}>
        <span className="flex w-full items-center gap-3">
          <LevelAvatar name={person.name} src={person.avatarUrl} level={null} size="sm" />
          <Name person={person} />
        </span>
        <span className="grid w-full grid-cols-4 gap-2">
          {RING_CADENCES.map((cadence) => {
            const ring = person.rings[cadence];
            return (
              <span key={cadence} className="flex min-w-0 flex-col items-center gap-1.5" title={`${CADENCE_LABEL[cadence]}: ${waitingText(ring)}`}>
                <StatusRing ring={ring} />
                <span className="flex max-w-full flex-col items-center t-meta">
                  <span className="font-display font-semibold text-text">{CADENCE_LABEL[cadence]}</span>
                  <span className="whitespace-nowrap tabular-nums text-text-muted">{countOf(ring)}</span>
                  <span className="sr-only">{STATUS_LOOK[statusOf(ring)].label}</span>
                </span>
              </span>
            );
          })}
        </span>
      </button>
    );
  }
  const ring = person.rings[tab];
  return (
    <button type="button" onClick={open} className={cn(PANEL_CLASS, CARD, 'items-center gap-3 p-3')}>
      <StatusRing ring={ring} large />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <Name person={person} />
        <span className="t-meta tabular-nums text-text-secondary">
          <span className="font-display font-semibold text-text">{STATUS_LOOK[statusOf(ring)].label}</span>
          {`, ${countOf(ring)} filled`}
        </span>
        {ring.waiting.length > 0 && <span className="line-clamp-2 t-meta text-text-muted">{waitingText(ring)}</span>}
      </span>
    </button>
  );
});
