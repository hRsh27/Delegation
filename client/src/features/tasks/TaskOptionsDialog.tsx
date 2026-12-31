import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Collapse, Combobox, PeoplePicker, SelectDropdown } from '../../components';
import { OptionsSheet, OptionSection, ChoiceChip, ChoiceIcon, ChoiceWrap } from '../../components/optionsSheet';
import { getStatusChipMeta } from '../../components/statusChip';
import { LabelsField } from '../tags/LabelsField';
import { MOVABLE_STATUSES, PRIORITY_MAP, STATUS_LABEL, TASK_CHIP_KEY } from './taskDisplay';
import { CATEGORY_OPTIONS, SORT_OPTIONS, type TaskSortKey, type TaskFilters } from './taskFilters';
import { BOARD_GROUP_OPTIONS, type BoardGroupBy } from './taskBoardGroups';
import { type TaskViewKey } from './taskViews';
import { CARD_FIELD_CONFIG, type CardFieldKey, type CardFieldVisibility } from './cardFields';
import { toggleValue } from '../../lib/toggleValue';
import type { Task } from '../../api/task';
import type { AssignableUser } from '../../api/users';
import type { Tag } from '../../api/tags';

type Place = { id: string; name: string };

interface TaskOptionsDialogProps {
  isOpen:           boolean;
  setIsOpen:        (open: boolean) => void;
  filters:          TaskFilters;
  onChange:         (patch: Partial<TaskFilters>) => void;
  onClearAll:       () => void;
  activeCount:      number;
  resultCount:      number;
  totalCount:       number;
  sort:             TaskSortKey;
  onSortChange:     (key: TaskSortKey) => void;
  view:             TaskViewKey;
  groupBy:          BoardGroupBy;
  onGroupByChange:  (key: BoardGroupBy) => void;
  fieldVisibility:  CardFieldVisibility;
  onToggleField:    (key: CardFieldKey) => void;
  assignableUsers?: AssignableUser[];
  tags?:            Tag[];
  storeOptions:     Place[];
  departmentOptions: Place[];
  canExport:        boolean;
  onExport:         () => void;
  hideCategory?:    boolean;
}

const PRIORITY_ORDER: Task['priority'][] = ['high', 'medium', 'low'];

const PlaceField = ({ label, places, value, onChange }: { label: string; places: Place[]; value: string; onChange: (id: string) => void }) => (
  <OptionSection label={label}>
    <Combobox label={label} value={value} onChange={onChange} placeholder="All" emptyOptionLabel="All" options={places.map((p) => ({ value: p.id, label: p.name }))} />
  </OptionSection>
);

/** What to show comes first, then the order it comes in. What a card says is a setting of its own, folded away at the end. */
export const TaskOptionsDialog = ({
  isOpen, setIsOpen, filters, onChange, onClearAll, activeCount, resultCount, totalCount,
  sort, onSortChange, view, groupBy, onGroupByChange, fieldVisibility, onToggleField,
  assignableUsers, tags, storeOptions, departmentOptions, canExport, onExport, hideCategory = false,
}: TaskOptionsDialogProps) => {
  const [fieldsOpen, setFieldsOpen] = useState(false);

  return (
    <OptionsSheet
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      activeCount={activeCount}
      subtitle={`${resultCount} of ${totalCount} delegations`}
      onReset={onClearAll}
      canReset={activeCount > 0}
      onExport={canExport ? onExport : undefined}
      showLabel={`Show ${resultCount} ${resultCount === 1 ? 'delegation' : 'delegations'}`}
      triggerLabel="Filter and sort"
      iconOnly
      plainOnPhone
    >
      <div className="flex flex-col gap-4">
        <OptionSection label="Status">
          <ChoiceWrap>
            {MOVABLE_STATUSES.map((s) => {
              const { icon, tone } = getStatusChipMeta(TASK_CHIP_KEY[s]);
              return (
                <ChoiceChip key={s} active={filters.status === s} onClick={() => onChange({ status: filters.status === s ? 'all' : s })} lead={<ChoiceIcon icon={icon} tone={tone} />}>
                  {STATUS_LABEL[s]}
                </ChoiceChip>
              );
            })}
          </ChoiceWrap>
        </OptionSection>

        <OptionSection label="Priority">
          <ChoiceWrap>
            {PRIORITY_ORDER.map((p) => (
              <ChoiceChip key={p} active={filters.priority.includes(p)} onClick={() => onChange({ priority: toggleValue(filters.priority, p) })} lead={<ChoiceIcon icon={PRIORITY_MAP[p].icon} tone={PRIORITY_MAP[p].solid} />}>
                {PRIORITY_MAP[p].label}
              </ChoiceChip>
            ))}
          </ChoiceWrap>
        </OptionSection>

        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          {!!assignableUsers?.length && (
            <>
              <OptionSection label="Given to">
                <PeoplePicker title="Given to" placeholder="Anyone" people={assignableUsers} departments={departmentOptions} selected={filters.assigneeIds} onChange={(assigneeIds) => onChange({ assigneeIds })} />
              </OptionSection>
              <OptionSection label="Given by">
                <PeoplePicker title="Given by" placeholder="Anyone" people={assignableUsers} departments={departmentOptions} selected={filters.raisedByIds} onChange={(raisedByIds) => onChange({ raisedByIds })} />
              </OptionSection>
            </>
          )}
          {storeOptions.length > 1 && <PlaceField label="Store" places={storeOptions} value={filters.storeId} onChange={(storeId) => onChange({ storeId })} />}
          {departmentOptions.length > 1 && <PlaceField label="Department" places={departmentOptions} value={filters.departmentId} onChange={(departmentId) => onChange({ departmentId })} />}
          {!!tags?.length && (
            <OptionSection label="Labels">
              <LabelsField hideHeading canCreate={false} tags={tags} selectedIds={filters.tagIds} onChange={(tagIds) => onChange({ tagIds })} />
            </OptionSection>
          )}
          {!hideCategory && (
            <OptionSection label="Kind">
              <SelectDropdown aria-label="Kind" value={filters.category} options={CATEGORY_OPTIONS.filter((o) => o.value !== 'work' || filters.category === 'work')} onChange={(category) => onChange({ category })} />
            </OptionSection>
          )}
        </div>
      </div>

      {view !== 'timeline' && (
        <div className="grid grid-cols-1 gap-x-3 gap-y-4 border-t border-border/60 pt-4 sm:grid-cols-2">
          <OptionSection label="Sort by">
            <SelectDropdown aria-label="Sort by" value={sort} options={SORT_OPTIONS} onChange={onSortChange} />
          </OptionSection>
          {view === 'board' && (
            <OptionSection label="Group the board by">
              <SelectDropdown aria-label="Group the board by" value={groupBy} options={BOARD_GROUP_OPTIONS} onChange={onGroupByChange} />
            </OptionSection>
          )}
        </div>
      )}

      {/* A phone lists rows, not cards, so there is nothing to choose there. */}
      <div className="flex flex-col border-t border-border/60 pt-1 max-sm:hidden">
        <button
          type="button"
          aria-expanded={fieldsOpen}
          aria-controls="task-card-fields"
          onClick={() => setFieldsOpen((was) => !was)}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg text-left text-sm font-medium text-text-secondary outline-none transition-colors duration-150 ease-out hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40"
        >
          What each card shows
          <ChevronDown className={cn('size-4 shrink-0 text-text-muted transition-transform duration-150', fieldsOpen && 'rotate-180')} aria-hidden />
        </button>
        <Collapse open={fieldsOpen} lazy id="task-card-fields">
          <div className="flex flex-wrap gap-2 p-1">
            {CARD_FIELD_CONFIG.map(({ key, label }) => (
              <ChoiceChip key={key} active={fieldVisibility[key]} onClick={() => onToggleField(key)}>{label}</ChoiceChip>
            ))}
          </div>
        </Collapse>
      </div>
    </OptionsSheet>
  );
};
