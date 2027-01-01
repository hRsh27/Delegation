import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PickerShell } from '../../../components/dateTime/PickerShell';
import { OptionList } from '../../../components/dropdown/OptionList';
import { plural } from '../checklistDisplay';
import type { CleanupChecklist } from '../../../api/checklistInstances';

interface ChecklistMultiPickerProps {
  checklists: CleanupChecklist[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  isLoading?: boolean;
  noun: 'checklist' | 'audit';
}

export const ChecklistMultiPicker = ({ checklists, selectedIds, onChange, isLoading = false, noun }: ChecklistMultiPickerProps) => {
  const [open, setOpen] = useState(false);
  const picked = checklists.filter((c) => selectedIds.includes(c.id));
  const toggle = (id: string) => onChange(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);

  const label = picked.length === 0 ? `Every ${noun}` : picked.length === 1 ? picked[0].title : `${picked.length} ${noun}s`;

  const trigger = (
    <button type="button" aria-label={`${noun === 'audit' ? 'Audit' : 'Checklist'}: ${label}`} title={picked.map((c) => c.title).join(', ') || undefined} className="field-box group flex cursor-pointer items-center gap-2 text-left">
      <span className={cn('min-w-0 flex-1 truncate', !picked.length && 'text-text-muted')}>{label}</span>
      <ChevronDown className={cn('size-4 shrink-0 text-text-light transition-transform duration-150', open && 'rotate-180')} aria-hidden />
    </button>
  );

  return (
    <PickerShell
      bare
      list
      open={open}
      onOpenChange={setOpen}
      trigger={trigger}
      title={`Pick ${noun}s`}
      subtitle={selectedIds.length ? `${selectedIds.length} picked` : undefined}
      done
    >
      <OptionList
        multiple
        searchable
        searchPlaceholder={`Search ${noun}s…`}
        isLoading={isLoading}
        emptyText={`No ${noun} has been given out yet.`}
        options={checklists.map((c) => ({ value: c.id, label: c.title, hint: `${plural(c.runs, noun === 'audit' ? noun : 'run')} so far` }))}
        selected={selectedIds}
        onToggle={toggle}
        topActions={selectedIds.length ? [{ key: 'clear', label: `Clear, use every ${noun}`, onSelect: () => onChange([]) }] : undefined}
      />
    </PickerShell>
  );
};
