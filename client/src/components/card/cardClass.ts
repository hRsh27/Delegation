/** The one card: a white surface on the tinted page, with a soft shadow and no line around it. Everything that looks like a card starts here. */
export const CARD_CLASS = 'card-surface rounded-2xl bg-surface shadow-card';

/** A card that opens something: a line shows under the pointer, and it gives a little when pressed. */
export const CARD_ACTION_CLASS =
  'border border-transparent transition-[border-color,background-color,scale] duration-150 ease-out hover:border-border-hover active:scale-[0.985]';

/** A card that is chosen or open beside the list. */
export const CARD_SELECTED_CLASS = 'border-primary-500 bg-primary-500/5 hover:border-primary-500';

/** Space inside a card. Cards at the same level of a page share it. */
export const CARD_PAD_CLASS = 'p-3 sm:p-4';

/** A block inside a card: a quiet tint, never a second card on top of the first. */
export const CARD_INSET_CLASS = 'rounded-xl bg-background';
