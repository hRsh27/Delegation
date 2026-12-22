import type { TagUsage } from '../../../api/tags';

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const isUnused = (tag: TagUsage) => tag.tickets + tag.tasks === 0;

export const usageText = (tag: TagUsage) =>
  [
    tag.tickets > 0 && plural(tag.tickets, 'ticket', 'tickets'),
    tag.tasks > 0 && plural(tag.tasks, 'delegation', 'delegations'),
  ].filter(Boolean).join(', ') || 'Not used';

/** Column widths shared by the list header and every row, so the figures line up from 640px up. */
export const LIST_COLS = {
  count: 'hidden w-24 shrink-0 text-right sm:block',
  status: 'hidden w-36 shrink-0 justify-end sm:flex',
};

/** The whole card or row toggles its checkbox for an Admin; everyone else gets a plain block. */
export const itemShell = (selectable: boolean, selected: boolean) => [
  'w-full text-left outline-none transition-[background-color,border-color] duration-150 ease-out',
  selectable ? 'cursor-pointer focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 active:scale-[0.985]' : '',
  selected ? 'bg-primary-500/5 dark:bg-primary-500/10' : '',
].join(' ');
