import { useState, type ComponentProps } from 'react';
import { Button, Modal } from '../../../../components';
import { RepeatPicker } from '../../recurrence/RepeatPicker';
import type { RepeatPattern } from '../../recurrence/repeatDraft';
import { PhoneFormRow } from './PhoneFormRow';

const PATTERN_LABEL: Record<RepeatPattern, string> = {
  WEEKLY: 'Weekly',
  MONTHLY_DAYS: 'Monthly',
  MONTHLY_WEEKDAY: 'Monthly',
  SPECIFIC_DATES: 'On picked dates',
};

export const PhoneRepeatRow = (props: ComponentProps<typeof RepeatPicker>) => {
  const { enabled, draft, result, disabled } = props;
  const [open, setOpen] = useState(false);
  const unfinished = enabled && 'error' in result;
  return (
    <>
      <PhoneFormRow
        label="Repeat"
        placeholder="Never"
        disabled={disabled}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        value={enabled && <span className={unfinished ? 'text-danger' : undefined}>{unfinished ? 'Not finished' : PATTERN_LABEL[draft.pattern]}</span>}
      />
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Does it repeat?"
        closeButtonClassName="sr-only focus-visible:not-sr-only"
        headerClassName="border-b-0 px-4 pb-1"
        bodyClassName="px-4 pt-0"
        footerClassName="border-t-0 px-4"
        footer={<Button size="lg" className="w-full font-display" onClick={() => setOpen(false)}>Done</Button>}
      >
        <RepeatPicker {...props} />
      </Modal>
    </>
  );
};
