import { memo } from 'react';
import { Check, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDoneTick } from '../../../lib/useTick';

interface ChecklistItemIconTileProps {
  icon: LucideIcon;
  done?: boolean;
  number?: number;
  /** On inside an audit: an open question stays grey, because red there means marks were lost. */
  audit?: boolean;
  /** An audit question that lost marks turns red instead of green. */
  cut?: boolean;
}

export const ChecklistItemIconTile = memo(function ChecklistItemIconTile({ icon: Icon, done = false, number, audit = false, cut = false }: ChecklistItemIconTileProps) {
  const { ticked, ref: tile } = useDoneTick<HTMLSpanElement>(done && !cut);
  if (number === undefined) {
    return (
      <span ref={tile} className="flex size-6 shrink-0 items-center justify-center text-text-muted" aria-hidden="true">
        {ticked
          ? <span className="tick-in flex size-6 items-center justify-center rounded-full bg-success text-white"><Check className="size-3.5" /></span>
          : <Icon className="size-4" strokeWidth={2} />}
      </span>
    );
  }
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      <span
        ref={tile}
        aria-label={`Question ${number}`}
        className={cn(
          'inline-flex h-6 min-w-6 items-center justify-center rounded-full border px-2 t-meta font-display font-bold leading-none tabular-nums transition-[color,background-color,border-color] duration-200 ease-out',
          done && cut ? 'border-danger bg-danger text-white' : done ? 'border-success bg-success text-white' : audit ? 'border-border-hover text-text-secondary' : 'border-danger text-danger',
        )}
      >
        {ticked ? <Check className="tick-in -mx-0.5 size-3.5" aria-hidden="true" /> : number}
      </span>
      {!audit && <Icon className="hidden size-4 text-text-muted sm:block" strokeWidth={2} aria-hidden="true" />}
    </span>
  );
});
