import { useEffect, useRef } from 'react';
import { Check, ChevronRight, Shirt, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PANEL_CLASS } from '../../../../components';
import type { CheckGroup } from './checkGroups';

const TOP_BAR_PX = 70;

const progressText = ({ complete, done, personIds, photosOwed }: CheckGroup) => {
  if (complete) return 'All checked';
  const checked = `${done} of ${personIds.size} checked`;
  return photosOwed > 0 ? `${checked}, ${photosOwed} ${photosOwed === 1 ? 'photo' : 'photos'} needed` : checked;
};

/** The first step of a uniform audit: whose list to check. */
export const CheckGroupChooser = ({ groups, onPick }: { groups: CheckGroup[]; onPick: (key: string) => void }) => {
  const ref = useRef<HTMLElement>(null);
  // Coming back from a long list, the page may be scrolled past the choices.
  useEffect(() => {
    const el = ref.current;
    if (el && el.getBoundingClientRect().top < TOP_BAR_PX) el.scrollIntoView({ block: 'start' });
  }, []);
  const allDone = groups.every((g) => g.complete);
  return (
    <section ref={ref} aria-label="Choose a list" className={cn(PANEL_CLASS, 'flex flex-col gap-1 p-3.5 pb-1 sm:p-4 sm:pb-1.5 scroll-mt-28')}>
      <div data-view-part="" className="flex items-start gap-2.5 pb-1.5">
        <Users size={18} className="mt-0.5 shrink-0 text-text-muted" aria-hidden />
        <div className="flex min-w-0 flex-col">
          <h2 className="t-section font-display font-bold text-text">{allDone ? 'Everyone is checked' : 'Who are you checking?'}</h2>
          <p className="t-meta text-text-muted">{allDone ? 'Open a list to look at it again' : 'Pick a list to see its people'}</p>
        </div>
      </div>
      <ul className="flex flex-col divide-y divide-border/60 border-t border-border/60">
        {groups.map((group) => (
          <li key={group.key} className="flex">
            <button
              type="button"
              onClick={() => onPick(group.key)}
              className={cn(
                'flex min-h-15 w-full cursor-pointer items-center gap-3 px-1.5 py-2.5 text-left outline-none',
                'transition-colors duration-150 ease-out hover:bg-surface-hover active:bg-surface-hover',
                'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]',
              )}
            >
              <span aria-hidden className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl text-white', group.complete ? 'bg-success-strong' : 'bg-solid-checklist')}>
                {group.complete ? <Check size={18} /> : <Shirt size={18} />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span data-view-key={group.key} className="t-card font-display font-bold leading-snug text-text break-words">{group.label}</span>
                <span className="t-meta text-text-muted tabular-nums">{progressText(group)}</span>
              </span>
              <ChevronRight size={16} aria-hidden className="shrink-0 text-text-muted" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
