import { Check, Merge, Tag as TagIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { IconChip, StateChip } from '../../../components';
import { labelChipClass, labelDotClass } from '../../../lib/labelColors';
import type { TagUsage } from '../../../api/tags';
import { isUnused } from './labelUsage';

export interface LabelItemProps {
  tag: TagUsage;
  selected: boolean;
  /** Only Admins can delete, so only they get a checkbox. */
  selectable: boolean;
  duplicate: boolean;
  onToggle: (id: string) => void;
}

export const SelectBox = ({ selected, mixed = false }: { selected: boolean; mixed?: boolean }) => (
  <span
    aria-hidden
    className={cn(
      'flex size-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors duration-150',
      selected || mixed ? 'border-primary-600 bg-primary-600 text-white' : 'border-border-hover bg-surface',
    )}
  >
    {selected && <Check size={12} strokeWidth={3.5} />}
    {!selected && mixed && <span className="h-0.5 w-2.5 rounded-full bg-white" />}
  </span>
);

export const LabelTile = ({ tag, size = 'sm' }: { tag: TagUsage; size?: 'sm' | 'lg' }) => (
  <span
    aria-hidden
    className={cn('flex shrink-0 items-center justify-center text-white', size === 'lg' ? 'size-9 rounded-xl' : 'size-7 rounded-lg', labelDotClass(tag))}
  >
    <TagIcon className={size === 'lg' ? 'size-4' : 'size-3.5'} />
  </span>
);

export const LabelStatus = ({ tag, duplicate }: { tag: TagUsage; duplicate: boolean }) => {
  if (duplicate) return <IconChip icon={Merge} tone="bg-danger" label="2 spellings" labelClassName="text-danger" />;
  const unused = isUnused(tag);
  return <StateChip active={!unused} label={unused ? 'Unused' : 'In use'} />;
};

/** The label's name in its own colour, the way it looks on a ticket, so each one reads as itself. */
export const LabelNameChip = ({ tag, size = 'md' }: { tag: Pick<TagUsage, 'name' | 'color'>; size?: 'sm' | 'md' }) => (
  <span className={cn('inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border', size === 'md' ? 'py-1 pr-3 pl-2' : 'py-0.5 pr-2.5 pl-1.5', labelChipClass(tag))}>
    <span aria-hidden className={cn('size-2 shrink-0 rounded-full ring-2 ring-white/60 dark:ring-black/20', labelDotClass(tag))} />
    <span className={cn('line-clamp-2 break-words font-display font-semibold leading-snug', size === 'md' ? 't-card' : 't-meta')}>{tag.name}</span>
  </span>
);
