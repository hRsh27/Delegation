import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';
import { CompactCard, COMPACT_CARD_TITLE } from '../../../components';
import { RunName } from '../instance/RunName';

export interface BoardFigure {
  label: string;
  value: string | number;
  /** Text colour. A zero stays quiet. */
  tone?: string;
}

interface StoreBoardCardProps {
  name: string;
  /** Left out where every card is of the same store. */
  storeName?: string;
  /** A short line under the name on wider screens. A phone has it in `line`. */
  note?: string | null;
  to: string;
  /** What the figures say, on one line for a phone. */
  line: string;
  chip: ReactNode;
  figures: readonly BoardFigure[];
}

/** One checklist at one store with its figures. The whole card opens it, date by date. */
export const StoreBoardCard = ({ name, storeName, note, to, line, chip, figures }: StoreBoardCardProps) => (
  <CompactCard
    title={<Link viewTransition to={to} data-view-key={to} className={cn(COMPACT_CARD_TITLE, 'text-text group-hover:text-primary-600 dark:group-hover:text-primary-300')}><RunName name={name} storeName={storeName} /></Link>}
    tags={storeName || note ? <span className="truncate t-meta font-display text-text-muted max-sm:hidden">{[storeName, note].filter(Boolean).join(' · ')}</span> : undefined}
    phoneLine={[storeName, line]}
    phoneAside={chip}
    menu={<span className="mr-2 mt-1.5 flex max-sm:hidden">{chip}</span>}
  >
    <dl className="mt-auto grid grid-cols-3 gap-3 border-t border-border/50 pt-3">
      {figures.map(({ label, value, tone = 'text-text' }) => (
        <div key={label} className="flex min-w-0 flex-col-reverse">
          <dt className="truncate t-meta font-display text-text-muted">{label}</dt>
          <dd className={cn('t-section font-display font-bold tabular-nums', value === 0 ? 'text-text-light' : tone)}>{value}</dd>
        </div>
      ))}
    </dl>
  </CompactCard>
);
