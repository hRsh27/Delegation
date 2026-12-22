import { Link } from 'react-router';
import { UserBulkPicker } from '../../UserBulkPicker';
import { BuilderQuickAdd } from './BuilderQuickAdd';
import { splitByVisible, type StorePeople } from './useStorePeople';

interface AssignPickerProps {
  storeIds: string[];
  assigneeIds: string[];
  onAssigneeIdsChange: (ids: string[]) => void;
  people: StorePeople;
}

export const AssignPicker = ({ storeIds, assigneeIds, onAssigneeIdsChange, people }: AssignPickerProps) => {
  const { shown, hidden } = splitByVisible(assigneeIds, people.storePersonIds);
  return (
    <>
      <UserBulkPicker
        storeIds={storeIds}
        selected={shown}
        onChange={(ids) => onAssigneeIdsChange([...hidden, ...ids])}
        emptyHint={
          <div className="flex flex-col gap-1.5 px-2 py-2 t-meta font-display text-text-muted">
            <span className="font-semibold text-text">Nobody works at {storeIds.length === 1 ? 'this store' : 'these stores'} yet.</span>
            <span>
              Set each person's store in{' '}
              <Link to="/admin/directory" className="font-semibold text-primary-700 underline underline-offset-2 hover:text-primary-800 dark:text-primary-300 dark:hover:text-primary-200">People & Teams</Link>
              , or go back and pick a different store.
            </span>
          </div>
        }
      />

      <BuilderQuickAdd
        kinds={['person', 'department']}
        storeIds={storeIds}
        onPersonCreated={(person) => onAssigneeIdsChange(assigneeIds.includes(person.id) ? assigneeIds : [...assigneeIds, person.id])}
      />
    </>
  );
};
