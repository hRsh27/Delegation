import { cn } from '@/lib/utils';
import { PHONE_ROW_CLASS } from '../tasks/phone/phoneClasses';

/** A row behind a tile: the hairline starts under the words. */
export const NOTIFICATION_ROW = cn(PHONE_ROW_CLASS, 'after:left-17');

export const NOTIFICATION_BUTTON =
  'flex w-full cursor-pointer items-start gap-3 bg-surface p-3 text-left outline-none transition-colors duration-150 ease-out active:bg-surface-hover pointer-fine:hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]';
