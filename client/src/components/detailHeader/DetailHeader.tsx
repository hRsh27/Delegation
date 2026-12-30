import type { ReactNode } from 'react';
import { Check, Loader2, MoreHorizontal, Pencil, X } from 'lucide-react';
import { SheetClose, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { CodeChip } from '../codeChip';
import { DETAIL_HEADER_CLASS, DETAIL_ICON_BUTTON_CLASS } from '../detailLayout';
import { Dropdown, type DropdownAction } from '../dropdown';

interface DetailHeaderProps {
  title: string;
  description: string;
  noun: 'delegation' | 'ticket';
  code: string;
  status: ReactNode;
  editing?: boolean;
  onEdit?: () => void;
  menu: DropdownAction[];
  isBusy?: boolean;
}

/** One line at the top of a detail sheet: status, edit, more, close. Phones show the code at the end of the sheet instead. */
export const DetailHeader = ({ title, description, noun, code, status, editing = false, onEdit, menu, isBusy = false }: DetailHeaderProps) => (
  <SheetHeader className={DETAIL_HEADER_CLASS}>
    <div className="flex items-center gap-2">
      <div className="flex flex-1 min-w-0 items-center gap-2">
        {status}
        <span className="max-sm:hidden"><CodeChip code={code} noun={noun} /></span>
      </div>

      <div className="flex shrink-0 items-center sm:gap-1">
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            aria-label={editing ? 'Done editing' : 'Edit'}
            title={editing ? 'Done editing' : 'Edit'}
            className={DETAIL_ICON_BUTTON_CLASS}
          >
            {editing ? <Check size={18} className="text-success" /> : <Pencil size={16} />}
          </button>
        )}
        <Dropdown
          title={noun === 'ticket' ? 'Ticket' : 'Delegation'}
          items={menu}
          trigger={(
            <button type="button" disabled={isBusy} aria-label="More actions" title="More actions" className={DETAIL_ICON_BUTTON_CLASS}>
              {isBusy ? <Loader2 size={16} className="animate-spin" /> : <MoreHorizontal size={18} />}
            </button>
          )}
        />
        <SheetClose className={DETAIL_ICON_BUTTON_CLASS}>
          <X size={18} />
          <span className="sr-only">Close</span>
        </SheetClose>
      </div>
    </div>

    <SheetTitle className="sr-only">{title}</SheetTitle>
    <SheetDescription className="sr-only">{description}</SheetDescription>
  </SheetHeader>
);
