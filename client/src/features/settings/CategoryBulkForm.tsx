import { useState } from 'react';
import { Button, Modal } from '../../components';
import { Collapse } from '../../components/collapse';
import type { BulkCategoryChange, Category, CategoryPriority } from '../../api/categories';
import { FormField, FormGroup } from '../../components/form';
import { AssigneeField } from '../assignees/AssigneeField';
import { DepartmentField } from '../departments/DepartmentField';
import { useAssignableUsersQuery } from '../tickets/hook';
import { ChoicePills, DueWithin, type PillChoice } from './ChoicePills';
import { HOURS_ERROR, PRIORITY_CHOICES, hoursText, isHours } from './categoryChoices';
import { useBulkUpdateCategoriesMutation, useCategoryDefaults, useDepartmentsQuery } from './hook';

const KEEP = 'keep';
type Keep = typeof KEEP;
const KEEP_CHOICE = { value: KEEP, label: 'Keep as is' } as const;

const PRIORITY_OPTIONS: readonly PillChoice<Keep | '' | CategoryPriority>[] = [KEEP_CHOICE, { value: '', label: 'Not set' }, ...PRIORITY_CHOICES];
const PEOPLE_OPTIONS: readonly PillChoice<Keep | 'head' | 'pick'>[] = [KEEP_CHOICE, { value: 'head', label: 'Team head picks' }, { value: 'pick', label: 'Choose people' }];
const STATUS_OPTIONS: readonly PillChoice<Keep | 'on' | 'off'>[] = [KEEP_CHOICE, { value: 'on', label: 'On' }, { value: 'off', label: 'Off' }];

interface CategoryBulkFormProps {
  categories: readonly Category[];
  onClose: () => void;
  onDone: () => void;
}

/** Changes many categories at once. Whatever is left on "Keep as is" is not sent. */
export const CategoryBulkForm = ({ categories, onClose, onDone }: CategoryBulkFormProps) => {
  const { data: departments, isPending } = useDepartmentsQuery();
  const { standardHours } = useCategoryDefaults();
  const update = useBulkUpdateCategoriesMutation();
  const [departmentId, setDepartmentId] = useState('');
  const [peopleMode, setPeopleMode] = useState<Keep | 'head' | 'pick'>(KEEP);
  const [people, setPeople] = useState<string[]>([]);
  const [priority, setPriority] = useState<Keep | '' | CategoryPriority>(KEEP);
  const [hours, setHours] = useState<string>(KEEP);
  const [status, setStatus] = useState<Keep | 'on' | 'off'>(KEEP);

  const count = `${categories.length} ${categories.length === 1 ? 'category' : 'categories'}`;
  const teams = new Set(categories.map((c) => c.departmentId?.id));
  // A person can only be picked from the category's own team, so all of them must share one.
  const teamId = departmentId || (teams.size === 1 ? [...teams][0] : undefined);
  const { data: teamPeople, isLoading: peopleLoading } = useAssignableUsersQuery(teamId, undefined, undefined, peopleMode === 'pick' && !!teamId);
  const hoursError = hours !== KEEP && hours && !isHours(hours) ? HOURS_ERROR : undefined;

  const change: BulkCategoryChange = {
    ...(departmentId && { departmentId }),
    ...(peopleMode === 'head' && { assigneeIds: [] }),
    ...(peopleMode === 'pick' && people.length > 0 && { assigneeIds: people }),
    ...(priority !== KEEP && { priority: priority || null }),
    ...(hours !== KEEP && !hoursError && { tatHours: hours ? Number(hours) : null }),
    ...(status !== KEEP && { isActive: status === 'on' }),
  };
  const changes = Object.keys(change).length;
  const peopleMissing = peopleMode === 'pick' && people.length === 0;

  const save = () => update.mutate({ ids: categories.map((c) => c.id), change }, { onSuccess: onDone });

  return (
    <Modal
      open
      onClose={onClose}
      title={`Edit ${count}`}
      description="Only what you change here is changed. The rest stays as it is on each one."
      dirty={(changes > 0 || peopleMissing) && !update.isPending}
      size="lg"
      draggable
      footer={
        <>
<Button type="button" variant="outline" onClick={onClose} disabled={update.isPending}>Cancel</Button>
<Button type="button" variant="primary" onClick={save} isLoading={update.isPending} disabled={changes === 0 || !!hoursError || peopleMissing}>Save changes</Button>
</>
      }
    >
      <div className="load-in flex flex-col gap-5">
        <FormGroup title="Goes to" note={departmentId && "People from another team are taken off, because a category's people come from its own team."}>
          <FormField htmlFor="bulk-team" label="Team">
            <DepartmentField
              id="bulk-team"
              value={departmentId}
              onChange={(id) => { setDepartmentId(id); setPeople([]); }}
              departments={departments}
              isLoading={isPending}
              noneLabel="Keep as is"
            />
          </FormField>
          <FormField stack label="People" hint={peopleMode === 'pick' && !teamId ? 'These belong to different teams. Pick one team above to choose its people.' : peopleMissing ? 'Pick at least one person, or go back to "Keep as is".' : undefined}>
            <ChoicePills label="People" value={peopleMode} options={PEOPLE_OPTIONS} onChange={setPeopleMode} />
            <Collapse open={peopleMode === 'pick' && !!teamId}>
              <div className="pt-1.5">
                <AssigneeField hideLabel allowCreate={false} pickerTitle="People" selectedIds={people} onChange={setPeople} users={teamPeople} isLoading={peopleLoading} emptyText="Nobody is in this team yet." />
              </div>
            </Collapse>
          </FormField>
        </FormGroup>
        <FormGroup title="Starts with">
          <FormField stack label="Priority">
            <ChoicePills label="Priority" value={priority} options={PRIORITY_OPTIONS} onChange={setPriority} />
          </FormField>
          <FormField stack label="Due within">
            <DueWithin id="bulk-hours" value={hours} onChange={setHours} before={[KEEP_CHOICE]} emptyLabel={standardHours ? `Default, ${hoursText(standardHours)}` : 'Default'} error={hoursError} />
          </FormField>
          <FormField stack label="On for new tickets">
            <ChoicePills label="On for new tickets" value={status} options={STATUS_OPTIONS} onChange={setStatus} />
          </FormField>
        </FormGroup>
      </div>
    </Modal>
  );
};
