import { useEffect, useRef } from 'react';
import { Check, ChevronRight, Shirt } from 'lucide-react';
import { cn } from '@/lib/utils';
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
    <section ref={ref} aria-label="Choose a list" className="flex flex-col gap-3 scroll-mt-28">
      <h2 data-view-part="" className="t-section font-display font-bold text-text">{allDone ? 'Everyone is checked' : 'Who are you checking?'}</h2>
      <ul className="grid grid-cols-2 gap-2 sm:gap-3">
        {groups.map((group) => (
          <li key={group.key} className="flex">
            <button
              type="button"
              onClick={() => onPick(group.key)}
              className={cn(
                'relative flex min-h-20 w-full cursor-pointer flex-col items-start gap-2.5 rounded-xl border border-border/60 bg-surface p-3 text-left outline-none sm:flex-row sm:items-center sm:gap-3 sm:p-4',
                'transition-[background-color,border-color,transform] duration-150 ease-out hover:border-border-hover hover:bg-surface-hover active:scale-[0.985]',
                'focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]',
              )}
            >
              <span aria-hidden className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl text-white sm:size-11', group.complete ? 'bg-success-strong' : 'bg-solid-checklist')}>
                {group.complete ? <Check size={20} /> : <Shirt size={20} />}
              </span>
              <span className="flex w-full min-w-0 flex-1 flex-col gap-0.5">
                <span data-view-key={group.key} className="t-card font-display font-bold leading-snug text-text break-words">{group.label}</span>
                <span className="t-meta text-text-muted tabular-nums">{progressText(group)}</span>
              </span>
              <ChevronRight size={16} aria-hidden className="shrink-0 text-text-muted max-sm:absolute max-sm:right-3 max-sm:top-5.5" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
