import { AssigneeField } from '../../../assignees/AssigneeField';
import { LabelsDropdown } from '../../../tags/LabelsDropdown';
import { TaskFormDepartmentField } from '../../TaskFormDepartmentField';
import type { TaskPropertiesProps } from '../../TaskProperties';
import { useLabelEdits, usePropertyEdits } from '../../taskPropertyEdits';
import { PhoneDueRow } from './PhoneDueRow';
import { PhoneFormPriority } from './PhoneFormPriority';
import { PhoneFormGroup, PhoneFormRow } from './PhoneFormRow';
import { LabelsValue, PeopleValue, TeamsValue } from './PhoneFormValues';

type PhoneTaskFieldsProps = Omit<TaskPropertiesProps, 'editing' | 'currentUserId'>;

/** The details of a delegation being edited on a phone. Each row saves as soon as its choice is made. */
export const PhoneTaskFields = (props: PhoneTaskFieldsProps) => {
  const { task, canEditDetails, canAssign, canReassign, canCreateLabels, nameOf, isLoadingUsers, departments, isLoadingDepts, onUpdate, onChangeDepartment } = props;
  const { selectedIds, scopeDepartmentIds, pickerUsers, peopleCount, changePeople, changeDepartments, saveDue } = usePropertyEdits(props);
  const labels = useLabelEdits(task, onUpdate);
  const teamNames = scopeDepartmentIds.flatMap((id) => departments?.find((d) => d.id === id)?.name ?? []);

  return (
    <>
      <PhoneFormGroup>
        {canAssign && canReassign && (
          <AssigneeField
            selectedIds={selectedIds}
            onChange={changePeople}
            users={pickerUsers}
            isLoading={isLoadingUsers}
            pickerTitle="Who does it?"
            trigger={<PhoneFormRow label="Assigned to" value={selectedIds.length > 0 && <PeopleValue names={selectedIds.map((id) => nameOf(id) ?? 'Someone')} />} />}
          />
        )}
        {canEditDetails && canReassign && (
          <TaskFormDepartmentField
            hideLabel
            value={task.departmentId ?? ''}
            onChange={(id) => onChangeDepartment(id || null)}
            multiple={canAssign}
            selectedIds={scopeDepartmentIds}
            onChangeMany={changeDepartments}
            peopleCount={peopleCount}
            departments={departments}
            isLoading={isLoadingDepts}
            trigger={<PhoneFormRow label="Team" value={teamNames.length > 0 && <TeamsValue names={teamNames} />} />}
          />
        )}
        {canEditDetails && <PhoneDueRow value={task.dueDate ? new Date(task.dueDate) : null} onChange={saveDue} />}
      </PhoneFormGroup>

      {canEditDetails && (
        <>
          <PhoneFormPriority value={task.priority} onChange={(priority) => onUpdate({ priority })} />
          <PhoneFormGroup>
            <LabelsDropdown
              plain
              tags={labels.known}
              selectedIds={labels.ids}
              onChange={labels.change}
              canCreate={canCreateLabels}
              trigger={<PhoneFormRow label="Labels" placeholder="None" value={labels.ids.length > 0 && <LabelsValue tags={labels.ids.flatMap((id) => labels.known.find((t) => t.id === id) ?? [])} />} />}
            />
          </PhoneFormGroup>
        </>
      )}
    </>
  );
};
