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
        footer={(
          <>
{onReset && <Button variant="outline" disabled={count === 0} onClick={onReset}>Clear</Button>}
<Button onClick={close}>{doneLabel}</Button>
</>
        )}
      >
        {children}
      </Modal>
    </>
  );
};
