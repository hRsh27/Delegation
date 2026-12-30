import { useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Building2, CalendarDays, Flag, ShieldCheck, Tag as TagIcon, UserRound, UserRoundPen } from 'lucide-react';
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
import { useTagsQuery } from '../tags/hook';
import { assignableUsersQueryOptions, type useDepartmentsQuery } from '../tickets/hook';
import { PROPERTY_TRIGGER_CLASS } from '../tickets/detail/propertyStyles';
import { taskAssigneeIds } from './cardFields';
import { PRIORITY_MAP, endOfDay } from './taskDisplay';
import { TaskFormDepartmentField } from './TaskFormDepartmentField';
import { TaskPriorityChipPicker } from './TaskPriorityChipPicker';
import { taskTat } from './taskTat';
import type { Task, UpdateTaskPayload } from '../../api/task';
import type { AssignableUser } from '../../api/users';

interface TaskPropertiesProps {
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
  onChangeDepartment: (departmentId: string | null) => void;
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
  const { data: tags } = useTagsQuery();
  const current = task.tags ?? [];
  const serverIds = current.map((t) => t.id).join(',');
  const [ids, setIds] = useState<string[]>(() => current.map((t) => t.id));
  const [syncedFrom, setSyncedFrom] = useState(serverIds);
  if (serverIds !== syncedFrom) {
    setSyncedFrom(serverIds);
    setIds(current.map((t) => t.id));
  }
  const known = [...(tags ?? []), ...current.filter((t) => !tags?.some((k) => k.id === t.id))];
  return <LabelsField hideHeading tags={known} selectedIds={ids} onChange={(next) => { setIds(next); onUpdate({ tagIds: next }); }} canCreate={canCreate} />;
};

const PropertyFields = ({
  task, canEditDetails, canAssign, canReassign, canCreateLabels, allUsers, isLoadingUsers, departments, isLoadingDepts, onUpdate, onChangeDepartment,
}: Omit<TaskPropertiesProps, 'editing' | 'currentUserId' | 'nameOf'>) => {
  const selectedIds = taskAssigneeIds(task);
  const [extraDepartmentIds, setExtraDepartmentIds] = useState<string[]>(() =>
    (task.departmentApprovals ?? []).map((a) => a.departmentId).filter((id) => id !== task.departmentId),
  );
  const extraPeople = useQueries({
    queries: extraDepartmentIds.map((id) => ({ ...assignableUsersQueryOptions(id), enabled: canAssign && canReassign })),
    combine: (results) => results.flatMap((r) => r.data ?? []),
  });
  const peoplePool = useMemo(() => [...new Map([...(allUsers ?? []), ...extraPeople].map((u) => [u.id, u])).values()], [allUsers, extraPeople]);
  const scopeDepartmentIds = [task.departmentId, ...extraDepartmentIds].filter((id): id is string => !!id);
  const pickerUsers = task.departmentId
    ? peoplePool.filter((u) => (!!u.departmentId && scopeDepartmentIds.includes(u.departmentId)) || selectedIds.includes(u.id))
    : peoplePool;

  const changeDepartments = (ids: string[]) => {
    const [primary = '', ...extras] = ids;
    const dropped = extraDepartmentIds.filter((d) => d !== primary && !extras.includes(d));
    setExtraDepartmentIds(extras);
    if (dropped.length) {
      const keep = selectedIds.filter((id) => !dropped.includes(peoplePool.find((u) => u.id === id)?.departmentId ?? ''));
      if (keep.length !== selectedIds.length) onUpdate({ assigneeId: keep[0] ?? null, additionalAssigneeIds: keep.slice(1) });
    }
    if (primary !== (task.departmentId ?? '')) {
      if (primary && scopeDepartmentIds.includes(primary)) onUpdate({ departmentId: primary });
      else onChangeDepartment(primary || null);
    }
  };

  const saveDue = (due: Date | null) => {
    if (!due) { onUpdate({ startDate: null, dueDate: null }); return; }
    const start = task.startDate && new Date(task.startDate) <= due ? task.startDate : null;
    onUpdate({ startDate: start, dueDate: (due.getHours() || due.getMinutes() ? due : endOfDay(due)).toISOString() });
  };

  return (
    <div className="flex flex-col gap-4">
      {canAssign && canReassign && (
        <DetailField label="Assigned to">
          <AssigneeField
            hideLabel
            selectedIds={selectedIds}
            onChange={(ids) => onUpdate({ assigneeId: ids[0] ?? null, additionalAssigneeIds: ids.slice(1) })}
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
                peopleCount={(id) => selectedIds.filter((p) => peoplePool.find((u) => u.id === p)?.departmentId === id).length}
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
  const scored = !task.declinedAt && !task.awaitingHeadApproval && task.status !== 'draft';
  return (
    <aside aria-label="Delegation details" className={DETAIL_ASIDE_CLASS}>
      {editing
        ? <PropertyFields {...props} />
        : <PropertyLines task={task} currentUserId={currentUserId} nameOf={nameOf} departmentName={departments?.find((d) => d.id === task.departmentId)?.name} />}
      {!editing && scored && <ItemScoreCard scoreAt={(now) => taskScore(task, now)} noun="delegation" />}
    </aside>
  );
};
