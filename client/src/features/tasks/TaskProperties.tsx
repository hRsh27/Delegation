import { useMemo, useState, type ReactNode } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Building2, CalendarDays, Flag, ShieldCheck, Tag as TagIcon, UserRound, UserRoundPen, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DatePicker } from '../../components';
import { PriorityChip } from '../../components/priorityChip';
import { TagChip } from '../../components/tagChip';
import { TatChip } from '../../components/tatChip';
import { DETAIL_ASIDE_CLASS } from '../../components/detailLayout';
import { ItemScoreCard } from '../../components/itemScoreCard/ItemScoreCard';
import { avatarColorClass } from '../../lib/avatarColors';
import { formatDayTime } from '../../lib/dateFormat';
import { getInitials } from '../../lib/getInitials';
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

const VALUE_CLASS = 't-card font-display font-semibold text-text break-words';
const LIST_CLASS = 'flex flex-col max-lg:rounded-xl max-lg:border max-lg:border-border/60 max-lg:px-3';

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

const Line = ({ label, icon: Icon, children }: { label: string; icon: LucideIcon; children: ReactNode }) => (
  <div className="flex min-h-10 items-center justify-between gap-4 border-b border-border/50 py-1.5 last:border-b-0">
    <dt className="flex shrink-0 items-center gap-2 t-meta text-text-muted">
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </dt>
    <dd className="flex min-w-0 flex-wrap items-center justify-end gap-x-2 gap-y-1.5 text-right">{children}</dd>
  </div>
);

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-1.5">
    <p className="t-label">{label}</p>
    {children}
  </div>
);

const Person = ({ name }: { name: string }) => (
  <span className="inline-flex min-w-0 items-center gap-1.5">
    <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full t-meta font-bold text-white', avatarColorClass(name))} aria-hidden="true">
      {getInitials(name).slice(0, 1)}
    </span>
    <span className={VALUE_CLASS}>{name}</span>
  </span>
);

const DueLine = ({ task }: { task: Task }) => {
  const tat = taskTat(task, useSharedNow());
  return (
    <Line label="Due" icon={CalendarDays}>
      {task.dueDate
        ? <span className={cn(VALUE_CLASS, 'tabular-nums', tat.state === 'late' && 'text-danger')}>{formatDayTime(new Date(task.dueDate))}</span>
        : <span className="t-meta text-text-muted">No due date</span>}
      <TatChip tat={tat} compact hideNone />
    </Line>
  );
};

const PropertyLines = ({ task, departmentName, currentUserId, nameOf }: { departmentName?: string } & Pick<TaskPropertiesProps, 'task' | 'currentUserId' | 'nameOf'>) => {
  const people = taskAssigneeIds(task).map((id) => ({ id, name: nameOf(id) ?? 'Someone' }));
  return (
    <dl className={LIST_CLASS}>
      <Line label="Assigned to" icon={UserRound}>
        {people.length ? people.map((p) => <Person key={p.id} name={p.name} />) : <span className="t-meta text-text-muted">Nobody yet</span>}
      </Line>
      <DueLine task={task} />
      <Line label="Priority" icon={Flag}><PriorityChip meta={PRIORITY_MAP[task.priority]} /></Line>
      {departmentName && <Line label="Team" icon={Building2}><span className={VALUE_CLASS}>{departmentName}</span></Line>}
      <Line label="Given by" icon={UserRoundPen}><span className={VALUE_CLASS}>{task.userId === currentUserId ? 'You' : nameOf(task.userId) ?? 'Someone'}</span></Line>
      {!!task.reviewers?.length && (
        <Line label="Reviewers" icon={ShieldCheck}>
          <span className={VALUE_CLASS}>{task.reviewers.map((r) => `${r.firstName}${r.lastName ? ` ${r.lastName}` : ''}`).join(', ')}</span>
        </Line>
      )}
      {!!task.tags?.length && (
        <Line label="Labels" icon={TagIcon}>{task.tags.map((tag) => <TagChip key={tag.id} tag={tag} />)}</Line>
      )}
    </dl>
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
        <Field label="Assigned to">
          <AssigneeField
            hideLabel
            selectedIds={selectedIds}
            onChange={(ids) => onUpdate({ assigneeId: ids[0] ?? null, additionalAssigneeIds: ids.slice(1) })}
            users={pickerUsers}
            isLoading={isLoadingUsers}
          />
        </Field>
      )}
      {canEditDetails && (
        <>
          <Field label="Due">
            <DatePicker due commitOnClose className="w-full" value={task.dueDate ? new Date(task.dueDate) : null} onChange={saveDue} placeholder="Add due date" />
          </Field>
          <Field label="Priority">
            <TaskPriorityChipPicker value={task.priority} onChange={(v) => onUpdate({ priority: v })} fullWidth />
          </Field>
          {canReassign && (
            <Field label="Team">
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
            </Field>
          )}
          <Field label="Labels"><LabelsEditor task={task} canCreate={canCreateLabels} onUpdate={onUpdate} /></Field>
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
