import { useState } from 'react';
import { Button, Modal } from '../../../../components';
import { OptionList, type ListAction, type ListOption } from '../../../../components/dropdown/OptionList';

interface PhoneChooseSheetProps {
  title: string;
  description: string;
  options: ListOption[];
  /** What is ticked when it opens. */
  initial?: string;
  /** Says what the button does with the ticked option. */
  confirmLabel: (option: ListOption | undefined) => string;
  /** Lets the button be pressed with what was already chosen. */
  allowInitial?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
  actions?: ListAction[];
  isLoading?: boolean;
  isPending?: boolean;
  onCancel: () => void;
  onConfirm: (value: string) => void;
}

/** Pick one from a list, then press the button that says what will happen. */
export const PhoneChooseSheet = ({
  title, description, options, initial, confirmLabel, allowInitial = false, searchPlaceholder, emptyText, actions, isLoading, isPending = false, onCancel, onConfirm,
}: PhoneChooseSheetProps) => {
  const [value, setValue] = useState(initial);
  const picked = options.find((o) => o.value === value);
  return (
    <Modal
      open
      onClose={() => { if (!isPending) onCancel(); }}
      title={title}
      description={description}
      closeButtonClassName="sr-only focus-visible:not-sr-only"
      headerClassName="border-b-0 pb-2"
      contentClassName="max-h-[72dvh]"
      bodyClassName="overflow-hidden pl-5 pr-4 py-0"
      footerClassName="border-t-0"
      footer={(
        <Button size="lg" className="w-full min-w-0 font-display" disabled={!picked || (!allowInitial && value === initial)} isLoading={isPending} onClick={() => { if (value !== undefined) onConfirm(value); }}>
          <span className="truncate">{confirmLabel(picked)}</span>
        </Button>
      )}
    >
      <OptionList lined label={title} options={options} selected={value === undefined ? [] : [value]} searchPlaceholder={searchPlaceholder} emptyText={emptyText} actions={actions} isLoading={isLoading} onToggle={setValue} />
    </Modal>
  );
};
