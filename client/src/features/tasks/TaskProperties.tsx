import { Building2, CalendarDays, CalendarPlus, Flag, ShieldCheck, Tag as TagIcon, UserRound, UserRoundPen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DatePicker } from '../../components';
import { PriorityChip } from '../../components/priorityChip';
import { TagChip } from '../../components/tagChip';
import { TatChip } from '../../components/tatChip';
import { DETAIL_ASIDE_CLASS } from '../../components/detailLayout';
import { DETAIL_LINE_EMPTY, DETAIL_LINE_VALUE, DetailField, DetailLine, DetailLines, DetailPerson } from '../../components/detailLines';
import { ItemScoreCard } from '../../components/itemScoreCard/ItemScoreCard';
import { formatDayTime } from '../../lib/dateFormat';
import { taskScore } from '../../lib/itemScore';
import { useSharedNow } from '../../lib/useSharedNow';
import { AssigneeField } from '../assignees/AssigneeField';
import { LabelsField } from '../tags/LabelsField';
import type { useDepartmentsQuery } from '../tickets/hook';
import { PROPERTY_TRIGGER_CLASS } from '../tickets/detail/propertyStyles';
import { createdOn, taskAssigneeIds } from './cardFields';
import { PRIORITY_MAP } from './taskDisplay';
import { TaskFormDepartmentField } from './TaskFormDepartmentField';
import { TaskPriorityChipPicker } from './TaskPriorityChipPicker';
import { useLabelEdits, usePropertyEdits } from './taskPropertyEdits';
import { taskTat } from './taskTat';
import { PhoneTaskFields } from './phone/form/PhoneTaskFields';
import { useIsPhone } from '../../lib/useMediaQuery';
import type { Task, UpdateTaskPayload } from '../../api/task';
import type { AssignableUser } from '../../api/users';

export interface TaskPropertiesProps {
  task: Task;
  editing: boolean;
  /** May change the priority, due date, labels and team. */
  canEditDetails: boolean;
  /** May choose who does it. A head can do this on work somebody else gave to the team. */
  canAssign: boolean;
  canReassign: boolean;
  canCreateLabels: boolean;
  currentUserId?: string;
  nameOf: (id: string | null | undefined) => string | undefined;
  allUsers: AssignableUser[] | undefined;
  isLoadingUsers: boolean;
  departments: ReturnType<typeof useDepartmentsQuery>['data'];
  isLoadingDepts: boolean;
  onUpdate: (payload: UpdateTaskPayload) => void;
  /** `alsoIn` are the other teams on it, whose people stay. */
  onChangeDepartment: (departmentId: string | null, alsoIn?: string[]) => void;
}

const DueLine = ({ task }: { task: Task }) => {
  const tat = taskTat(task, useSharedNow());
  return (
    <DetailLine label="Due" icon={CalendarDays}>
      {task.dueDate
        ? <span className={cn(DETAIL_LINE_VALUE, 'tabular-nums', tat.state === 'late' && 'text-danger')}>{formatDayTime(new Date(task.dueDate))}</span>
        : <span className={DETAIL_LINE_EMPTY}>No due date</span>}
      <TatChip tat={tat} compact hideNone />
    </DetailLine>
  );
};

const PropertyLines = ({ task, departmentName, currentUserId, nameOf }: { departmentName?: string } & Pick<TaskPropertiesProps, 'task' | 'currentUserId' | 'nameOf'>) => {
  const people = taskAssigneeIds(task).map((id) => ({ id, name: nameOf(id) ?? 'Someone' }));
  return (
    <DetailLines>
      <DetailLine label="Assigned to" icon={UserRound}>
        {people.length ? people.map((p) => <DetailPerson key={p.id} name={p.name} />) : <span className={DETAIL_LINE_EMPTY}>Nobody yet</span>}
      </DetailLine>
      <DueLine task={task} />
      <DetailLine label="Priority" icon={Flag}><PriorityChip meta={PRIORITY_MAP[task.priority]} /></DetailLine>
      {departmentName && <DetailLine label="Team" icon={Building2}><span className={DETAIL_LINE_VALUE}>{departmentName}</span></DetailLine>}
      <DetailLine label="Given by" icon={UserRoundPen}><span className={DETAIL_LINE_VALUE}>{task.userId === currentUserId ? 'You' : nameOf(task.userId) ?? 'Someone'}</span></DetailLine>
      <DetailLine label="Created on" icon={CalendarPlus}><span className={cn(DETAIL_LINE_VALUE, 'tabular-nums')}>{createdOn(task)}</span></DetailLine>
      {!!task.reviewers?.length && (
        <DetailLine label="Reviewers" icon={ShieldCheck}>
          <span className={DETAIL_LINE_VALUE}>{task.reviewers.map((r) => `${r.firstName}${r.lastName ? ` ${r.lastName}` : ''}`).join(', ')}</span>
        </DetailLine>
      )}
      {!!task.tags?.length && (
        <DetailLine label="Labels" icon={TagIcon}>{task.tags.map((tag) => <TagChip key={tag.id} tag={tag} />)}</DetailLine>
      )}
    </DetailLines>
  );
};

const LabelsEditor = ({ task, canCreate, onUpdate }: { task: Task; canCreate: boolean; onUpdate: (payload: UpdateTaskPayload) => void }) => {
  const { known, ids, change } = useLabelEdits(task, onUpdate);
  return <LabelsField hideHeading tags={known} selectedIds={ids} onChange={change} canCreate={canCreate} />;
};

const PropertyFields = (props: Omit<TaskPropertiesProps, 'editing' | 'currentUserId' | 'nameOf'>) => {
  const { task, canEditDetails, canAssign, canReassign, canCreateLabels, isLoadingUsers, departments, isLoadingDepts, onUpdate, onChangeDepartment } = props;
  const { selectedIds, scopeDepartmentIds, pickerUsers, peopleCount, changePeople, changeDepartments, saveDue } = usePropertyEdits(props);

  return (
    <div className="flex flex-col gap-4">
      {canAssign && canReassign && (
        <DetailField label="Assigned to">
          <AssigneeField
            hideLabel
            selectedIds={selectedIds}
            onChange={changePeople}
            users={pickerUsers}
            isLoading={isLoadingUsers}
          />
        </DetailField>
      )}
      {canEditDetails && (
        <>
          <DetailField label="Due">
            <DatePicker due commitOnClose className="w-full" value={task.dueDate ? new Date(task.dueDate) : null} onChange={saveDue} placeholder="Add due date" />
          </DetailField>
          <DetailField label="Priority">
            <TaskPriorityChipPicker value={task.priority} onChange={(v) => onUpdate({ priority: v })} fullWidth />
          </DetailField>
          {canReassign && (
            <DetailField label="Team">
              <TaskFormDepartmentField
                hideLabel
                value={task.departmentId ?? ''}
                onChange={(v) => onChangeDepartment(v || null)}
                multiple={canAssign}
                selectedIds={scopeDepartmentIds}
                onChangeMany={changeDepartments}
                peopleCount={peopleCount}
                departments={departments}
                isLoading={isLoadingDepts}
                triggerClassName={PROPERTY_TRIGGER_CLASS}
              />
            </DetailField>
          )}
          <DetailField label="Labels"><LabelsEditor task={task} canCreate={canCreateLabels} onUpdate={onUpdate} /></DetailField>
        </>
      )}
    </div>
  );
};

/** Reads as a short list. The pencil turns it into fields, so nobody scrolls past inputs they did not ask for. */
export const TaskProperties = ({ editing, currentUserId, nameOf, ...props }: TaskPropertiesProps) => {
  const { task, departments } = props;
  const isPhone = useIsPhone();
  const scored = !task.declinedAt && !task.awaitingHeadApproval && task.status !== 'draft';
  if (isPhone && editing) return <PhoneTaskFields {...props} nameOf={nameOf} />;
  return (
    <aside aria-label="Delegation details" className={DETAIL_ASIDE_CLASS}>
      {editing
        ? <PropertyFields {...props} />
        : <PropertyLines task={task} currentUserId={currentUserId} nameOf={nameOf} departmentName={departments?.find((d) => d.id === task.departmentId)?.name} />}
      {!editing && scored && <ItemScoreCard scoreAt={(now) => taskScore(task, now)} noun="delegation" />}
    </aside>
  );
};
