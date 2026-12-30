import type { MouseEvent } from 'react';

export const CHECKLIST_CARD_GRID = 'grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3';

/** A checklist in the card view: one short row on phones, so more fit; a taller card from `sm` up. */
export const CHECKLIST_CARD_CLASS = 'relative flex h-full cursor-pointer items-center gap-2 rounded-2xl border border-border/70 bg-surface py-2.5 pl-3 pr-1.5 sm:flex-col sm:items-stretch sm:gap-3 sm:p-4 '
  // Press feedback only when the card itself is pressed (its stretched title button), never when a control on it is.
  + 'transition-[border-color,background-color,transform] duration-200 ease-out hover:border-primary-500/40 has-[[data-card-open]:active]:scale-[0.985]';

export const CHECKLIST_CARD_TITLE_CLASS = 'min-w-0 cursor-pointer break-words text-left t-card font-display font-bold leading-snug outline-none line-clamp-2 '
  + 'after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-primary-500/40';

/** A card with a next step to take: on phones that button goes under the name, so neither is squeezed. */
export const CHECKLIST_DRAFT_CARD = {
  card: 'max-sm:flex-col max-sm:items-stretch max-sm:py-3 max-sm:pr-3',
  top: 'max-sm:min-h-7 max-sm:pr-10',
  corner: 'max-sm:absolute max-sm:right-1 max-sm:top-1',
} as const;

/** The one thing to do next on a card that is not running yet. */
export const CHECKLIST_CARD_ACTION_CLASS = 'relative z-10 inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-surface px-3 t-meta font-display font-semibold text-text-secondary outline-none transition-colors duration-150 hover:border-primary-300 hover:text-primary-700 focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:h-11 dark:hover:text-primary-300';

/**
 * The title's stretched ::after is meant to cover the card, but phone browsers send a tap on the footer text to that
 * text instead, so the card opens nothing. This handles taps on the card itself; the title button stays the keyboard path.
 * Taps on the menu and other controls are theirs, and clicks from portals (menu items, dialogs) are ignored.
 */
export const onCardPress = (run: () => void) => (e: MouseEvent<HTMLLIElement>) => {
  const target = e.target as HTMLElement;
  if (!e.currentTarget.contains(target) || target.closest('button, a, input, label, [role="switch"], [role="menuitem"]')) return;
  run();
};
