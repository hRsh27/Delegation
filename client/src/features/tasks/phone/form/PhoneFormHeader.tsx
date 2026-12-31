import type { ReactNode } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { DETAIL_ICON_BUTTON_CLASS } from '../../../../components/detailLayout';

interface PhoneFormHeaderProps {
  title: string;
  description: string;
  leave: 'back' | 'close';
  onLeave: () => void;
  /** Someone is typing: the bar offers Done, which closes the keyboard. */
  typing?: boolean;
  children?: ReactNode;
}

const closeKeyboard = () => {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
};

export const PhoneFormHeader = ({ title, description, leave, onLeave, typing = false, children }: PhoneFormHeaderProps) => {
  const Icon = leave === 'back' ? ArrowLeft : X;
  return (
    <SheetHeader className="gap-0 border-b-0 bg-surface px-1.5 py-1 text-left">
      <div className="flex min-h-11 items-center">
        <button type="button" onClick={onLeave} aria-label={leave === 'back' ? 'Back' : 'Close'} className={DETAIL_ICON_BUTTON_CLASS}>
          <Icon size={18} aria-hidden="true" />
        </button>
        <SheetTitle className="min-w-0 flex-1 truncate text-base font-display font-semibold text-text">{title}</SheetTitle>
        {typing ? (
          <button
            type="button"
            // Taking the focus here would put this button away before the tap lands.
            onMouseDown={(e) => e.preventDefault()}
            onClick={closeKeyboard}
            className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-base font-display font-semibold text-primary-600 outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:text-primary-300"
          >
            Done
          </button>
        ) : children}
      </div>
      <SheetDescription className="sr-only">{description}</SheetDescription>
    </SheetHeader>
  );
};
