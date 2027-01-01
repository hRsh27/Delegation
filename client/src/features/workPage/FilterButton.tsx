import { useState, type ReactNode } from 'react';
import { ListFilter } from 'lucide-react';
import { Button, Modal } from '../../components';
import { ToolbarButton } from './WorkToolbar';

interface FilterButtonProps {
  title?: string;
  /** How many filters are on. */
  count: number;
  /** Says what closing shows, such as "Show 4 requests". */
  doneLabel: string;
  /** Left out where there is nothing to clear. */
  onReset?: () => void;
  /** The button's words on a wide screen. */
  text?: string;
  children: ReactNode;
}

/** The filter button of a page and its popup. Choices apply at once; the button only closes it. */
export const FilterButton = ({ title = 'Filter', count, doneLabel, onReset, text, children }: FilterButtonProps) => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <ToolbarButton label={title} text={text} icon={ListFilter} count={count} onClick={() => setOpen(true)} />
      <Modal
        open={open}
        onClose={close}
        title={title}
        headerClassName="border-b-0 pb-2"
        closeButtonClassName="max-sm:sr-only max-sm:focus-visible:not-sr-only"
        bodyClassName="gap-4"
        footerClassName="border-t-0"
        footer={(
          <div className="flex w-full gap-2 sm:justify-end">
            {onReset && <Button variant="outline" disabled={count === 0} onClick={onReset} className="shrink-0 px-5 font-display">Clear</Button>}
            <Button onClick={close} className="min-w-0 max-sm:flex-1 font-display">{doneLabel}</Button>
          </div>
        )}
      >
        {children}
      </Modal>
    </>
  );
};
