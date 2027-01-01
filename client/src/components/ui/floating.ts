/**
 * Everything that opens beside its button (menus, selects, popovers) shares one gap, one edge margin and one motion,
 * and the same layer as modals, so whichever opened last is on top: a menu over its modal, and on phones the sheet a
 * field opens over the filter panel it sits in. A list of options keeps
 * clear of the title and buttons of the modal it opens from (see `placePopup`); other popups are boxed in only by the screen.
 */
export const FLOATING_GAP = 6;
export const FLOATING_EDGE = 12;

export const FLOATING_SURFACE = 'z-[80] rounded-2xl border border-transparent bg-surface shadow-float outline-none dark:border-border';

/** Unfolds out of the side nearest its button and folds back into it, a little faster than it came. The keyframes are in `index.css`. */
export const FLOATING_MOTION = 'float-motion';

/** On a phone the same things rise from the bottom instead: as quick as beside their button, because they open far more often than a full form. */
export const SHEET_MOTION = 'max-sm:data-[state=open]:duration-300 max-sm:data-[state=closed]:duration-200';
