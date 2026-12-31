import { MoreHorizontal } from 'lucide-react';
import { Dropdown, type DropdownAction } from '../dropdown';

/** Everything else that can be done with a card, beside its decision. */
export const MoreButton = ({ title, items }: { title: string; items: DropdownAction[] }) => (
  <Dropdown
    align="start"
    title={title}
    items={items}
    trigger={
      <button
        type="button"
        aria-label={`More for ${title}`}
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-muted outline-none transition-colors duration-150 ease-out hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:size-11"
      >
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>
    }
  />
);
