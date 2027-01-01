import type { ComponentPropsWithRef } from 'react';
import { cn } from '@/lib/utils';
import { CARD_CLASS, CARD_PAD_CLASS } from './cardClass';

interface CardProps extends ComponentPropsWithRef<'section'> {
  /** Off when the card holds a list whose rows run to its edges. */
  padded?: boolean;
}

/** A titled part of a page. Give it an `aria-label` or `aria-labelledby`. */
export const Card = ({ padded = true, className, ...props }: CardProps) => (
  <section className={cn(CARD_CLASS, 'flex min-w-0 flex-col', padded ? cn(CARD_PAD_CLASS, 'gap-3') : 'overflow-clip', className)} {...props} />
);
