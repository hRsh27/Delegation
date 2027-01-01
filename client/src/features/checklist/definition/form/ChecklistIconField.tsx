import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { PickerShell } from '@/components/dateTime/PickerShell';
import { cn } from '@/lib/utils';
import { ChecklistIconTile } from '../ChecklistIconTile';
import { CHECKLIST_ICON_KEYS, CHECKLIST_ICON_MAP } from '../checklistIconMap';
import { onRadioKeyDown } from '../builder/radioGroupKeys';
import type { ChecklistIcon } from '../../../../api/checklistDefinitions';

const ICON_NAME: Partial<Record<ChecklistIcon, string>> = {
  check: 'tick', hash: 'number', brush: 'cleaning brush', package: 'box', truck: 'delivery van', banknote: 'cash',
};
const nameOf = (key: ChecklistIcon) => ICON_NAME[key] ?? key.replace('-', ' ');

interface ChecklistIconFieldProps {
  value: ChecklistIcon;
  onChange: (value: ChecklistIcon) => void;
  /** The tile takes its colour from the checklist's name. */
  checklistName: string;
}

/** The checklist's icon beside its name: one small button, with the whole set in a popup. */
export const ChecklistIconField = ({ value, onChange, checklistName }: ChecklistIconFieldProps) => {
  const [open, setOpen] = useState(false);
  const pick = (key: ChecklistIcon) => {
    onChange(key);
    setOpen(false);
  };

  return (
    <div className="flex shrink-0 flex-col gap-1.5">
      <span className="flex items-center t-label">Icon</span>
      <PickerShell
        bare
        open={open}
        onOpenChange={setOpen}
        title="Pick an icon"
        popoverClassName="w-88 p-3"
        trigger={
          <button type="button" aria-label={`Icon: ${nameOf(value)}. Change it`} className="field-box group flex w-auto cursor-pointer items-center gap-1.5 px-2 py-0">
            <ChecklistIconTile icon={CHECKLIST_ICON_MAP[value]} name={checklistName} size="xs" />
            <ChevronDown size={16} className="shrink-0 text-text-light transition-transform duration-150 ease-out group-data-[state=open]:rotate-180" aria-hidden="true" />
          </button>
        }
      >
        <div role="radiogroup" aria-label="Checklist icon" className="grid grid-cols-6 gap-2 sm:grid-cols-7">
          {CHECKLIST_ICON_KEYS.map((key, index) => {
            const Icon = CHECKLIST_ICON_MAP[key];
            const chosen = value === key;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={chosen}
                aria-label={`${nameOf(key)} icon`}
                title={nameOf(key)}
                tabIndex={chosen ? 0 : -1}
                onClick={() => pick(key)}
                onKeyDown={(e) => onRadioKeyDown(e, index, CHECKLIST_ICON_KEYS.length, (next) => onChange(CHECKLIST_ICON_KEYS[next]))}
                className={cn(
                  'flex h-11 cursor-pointer items-center justify-center rounded-full border outline-none transition-[color,background-color,border-color,scale] duration-150 ease-out active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40 sm:pointer-fine:h-10',
                  chosen ? 'border-transparent bg-primary-700 text-white dark:bg-primary-600' : 'border-border/60 bg-surface text-text-secondary hover:border-border-hover hover:text-text',
                )}
              >
                <Icon size={18} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </PickerShell>
    </div>
  );
};
