import { cn } from '@/lib/utils';
import { CARD_ACTION_CLASS, CARD_CLASS, CARD_PAD_CLASS } from '../card';

export const ENTITY_CARD_CLASS = cn('group relative flex flex-col justify-between', CARD_CLASS, CARD_ACTION_CLASS, CARD_PAD_CLASS);

/** Kept as the name the pages already use for the one card surface. */
export const PANEL_CLASS = CARD_CLASS;
