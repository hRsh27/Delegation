import { useState, type ReactElement, type ReactNode } from 'react';
import { PickerShell } from '../../../../components/dateTime/PickerShell';
import { OptionList, type ListAction, type ListOption } from '../../../../components/dropdown/OptionList';
import { PhoneFormRow } from './PhoneFormRow';

interface PhonePickRowProps {
  label: string;
  /** Heads the sheet, such as "Which team?". */
  title: string;
  subtitle?: string;
  options: ListOption[];
  selected: readonly string[];
  onChange: (ids: string[]) => void;
  multiple?: boolean;
  /** Offers to choose nothing, as the first option of a single choice. */
  noneLabel?: string;
  /** Said on the row while nothing is chosen. */
  placeholder?: string;
  value?: ReactNode;
  searchPlaceholder?: string;
  isLoading?: boolean;
  disabled?: boolean;
  actions?: ListAction[];
  rowClassName?: string;
  trigger?: ReactElement;
}

const pickedText = (options: ListOption[], selected: readonly string[]): string | undefined => {
  const [first] = selected;
  const name = options.find((o) => o.value === first)?.label;
  if (!name) return undefined;
  return selected.length > 1 ? `${name} +${selected.length - 1}` : name;
};

/** A row that opens a list from the bottom: pick one, or several. */
export const PhonePickRow = ({
  label, title, subtitle, options, selected, onChange, multiple = false, noneLabel, placeholder, value, searchPlaceholder, isLoading, disabled, actions, rowClassName, trigger,
}: PhonePickRowProps) => {
  const [open, setOpen] = useState(false);
  const all = noneLabel ? [{ value: '', label: noneLabel }, ...options] : options;
  const text = pickedText(options, selected);
  const pick = (id: string) => {
    if (multiple) { onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]); return; }
    setOpen(false);
    onChange(id ? [id] : []);
  };
  return (
    <PickerShell
      bare
      list
      plain
      open={open}
      onOpenChange={(next) => setOpen(next && !disabled)}
      title={title}
      subtitle={subtitle}
      trigger={trigger ?? <PhoneFormRow label={label} disabled={disabled} placeholder={placeholder} className={rowClassName} value={value ?? (text && <span className="line-clamp-2 min-w-0 leading-snug">{text}</span>)} />}
    >
      <OptionList
        lined
        label={title}
        options={all}
        selected={multiple || selected.length ? selected : ['']}
        multiple={multiple}
        isLoading={isLoading}
        searchPlaceholder={searchPlaceholder}
        emptyText="Nothing to choose from"
        actions={actions?.map((action) => ({ ...action, onSelect: (query) => { setOpen(false); action.onSelect(query); } }))}
        onToggle={pick}
      />
    </PickerShell>
  );
};
