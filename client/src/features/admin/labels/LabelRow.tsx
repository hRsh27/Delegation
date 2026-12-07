import { memo } from 'react';
import { Check, Tag as TagIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { labelDotClass } from '../../../lib/labelColors';
import type { TagUsage } from '../../../api/tags';
import { isUnused, usageText } from './labelUsage';

const ROW_TONE = {
  on: 'border-primary-500 bg-primary-500/5',
  off: 'border-border/60 bg-surface hover:border-border-hover',
};

const BOX_TONE = {
  on: 'border-primary-600 bg-primary-600 text-white',
  off: 'border-border-hover',
};

interface LabelRowProps {
  tag: TagUsage;
  selected: boolean;
  onToggle: (id: string) => void;
}

export const LabelRow = memo(({ tag, selected, onToggle }: LabelRowProps) => {
  const unused = isUnused(tag);
  const state = selected ? 'on' : 'off';
  return (
    <li>
      <button
        type="button"
        role="checkbox"
        aria-checked={selected}
        onClick={() => onToggle(tag.id)}
        className={cn(
          'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-left outline-none transition-colors duration-150 active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40',
          ROW_TONE[state],
        )}
      >
        <span
          aria-hidden
          className={cn('flex size-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors duration-150', BOX_TONE[state])}
        >
          {selected && <Check size={12} strokeWidth={3.5} />}
        </span>
        <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-md text-white', labelDotClass(tag))} aria-hidden>
          <TagIcon className="size-3.5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate t-card font-display font-semibold text-text">{tag.name}</span>
          <span className={cn('truncate t-meta font-display', unused ? 'text-text-muted' : 'text-text-secondary')}>{usageText(tag)}</span>
        </span>
        {unused && <span className="shrink-0 rounded-md bg-surface-hover px-1.5 py-0.5 t-meta font-display font-semibold text-text-secondary">Unused</span>}
      </button>
    </li>
  );
});
LabelRow.displayName = 'LabelRow';
