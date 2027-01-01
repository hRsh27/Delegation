import { ArrowLeft, Loader2, MoreHorizontal, Pencil } from 'lucide-react';
import { SheetClose, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Dropdown, type DropdownAction } from '../../../components/dropdown';
import { DETAIL_ICON_BUTTON_CLASS } from '../../../components/detailLayout';

interface PhoneTaskHeaderProps {
  /** What it is, on the bar and over the menu. */
  noun?: string;
  /** Its number, under the title of the menu. */
  code?: string;
  title: string;
  description: string;
  menu: DropdownAction[];
  onEdit?: () => void;
  isBusy?: boolean;
}

export const PhoneTaskMenu = ({ noun = 'Delegation', code, menu, isBusy = false }: Pick<PhoneTaskHeaderProps, 'noun' | 'code' | 'menu' | 'isBusy'>) => (
  <Dropdown
    plain={!!code}
    title={noun}
    subtitle={code}
    items={menu}
    trigger={(
      <button type="button" disabled={isBusy} aria-label="More actions" className={DETAIL_ICON_BUTTON_CLASS}>
        {isBusy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <MoreHorizontal size={18} aria-hidden="true" />}
      </button>
    )}
  />
);

/** The top bar of a delegation or a ticket on a phone: back, what it is, edit and more. */
export const PhoneTaskHeader = ({ noun = 'Delegation', code, title, description, menu, onEdit, isBusy = false }: PhoneTaskHeaderProps) => (
  <SheetHeader className="gap-0 border-b-0 bg-surface px-1.5 py-1 text-left">
    <div className="flex items-center">
      <SheetClose className={DETAIL_ICON_BUTTON_CLASS} aria-label="Back">
        <ArrowLeft size={18} aria-hidden="true" />
      </SheetClose>
      <span className="min-w-0 flex-1 truncate text-base font-display font-semibold text-text" aria-hidden="true">{noun}</span>
      {onEdit && (
        <button type="button" onClick={onEdit} aria-label="Edit" className={DETAIL_ICON_BUTTON_CLASS}>
          <Pencil size={16} aria-hidden="true" />
        </button>
      )}
      <PhoneTaskMenu noun={noun} code={code} menu={menu} isBusy={isBusy} />
    </div>
    <SheetTitle className="sr-only">{title}</SheetTitle>
    <SheetDescription className="sr-only">{description}</SheetDescription>
  </SheetHeader>
);
