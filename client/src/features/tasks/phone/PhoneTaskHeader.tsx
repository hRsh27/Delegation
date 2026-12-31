import { ArrowLeft, Check, Loader2, MoreHorizontal, Pencil } from 'lucide-react';
import { SheetClose, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Dropdown, type DropdownAction } from '../../../components/dropdown';
import { DETAIL_ICON_BUTTON_CLASS } from '../../../components/detailLayout';

interface PhoneTaskHeaderProps {
  title: string;
  description: string;
  menu: DropdownAction[];
  editing?: boolean;
  onEdit?: () => void;
  isBusy?: boolean;
}

/** The top bar of a delegation on a phone: back, what it is, edit and more. */
export const PhoneTaskHeader = ({ title, description, menu, editing = false, onEdit, isBusy = false }: PhoneTaskHeaderProps) => (
  <SheetHeader className="gap-0 border-b-0 bg-surface px-1.5 py-1 text-left">
    <div className="flex items-center">
      <SheetClose className={DETAIL_ICON_BUTTON_CLASS} aria-label="Back">
        <ArrowLeft size={18} aria-hidden="true" />
      </SheetClose>
      <span className="min-w-0 flex-1 truncate text-base font-display font-semibold text-text" aria-hidden="true">Delegation</span>
      {onEdit && (
        <button type="button" onClick={onEdit} aria-label={editing ? 'Done editing' : 'Edit'} className={DETAIL_ICON_BUTTON_CLASS}>
          {editing ? <Check size={18} className="text-success" aria-hidden="true" /> : <Pencil size={16} aria-hidden="true" />}
        </button>
      )}
      <Dropdown
        title="Delegation"
        items={menu}
        trigger={(
          <button type="button" disabled={isBusy} aria-label="More actions" className={DETAIL_ICON_BUTTON_CLASS}>
            {isBusy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <MoreHorizontal size={18} aria-hidden="true" />}
          </button>
        )}
      />
    </div>
    <SheetTitle className="sr-only">{title}</SheetTitle>
    <SheetDescription className="sr-only">{description}</SheetDescription>
  </SheetHeader>
);
