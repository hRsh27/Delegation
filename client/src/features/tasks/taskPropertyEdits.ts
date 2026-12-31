import { useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { useTagsQuery } from '../tags/hook';
import { assignableUsersQueryOptions } from '../tickets/hook';
import { taskAssigneeIds } from './cardFields';
import { endOfDay } from './taskDisplay';
import type { Task, UpdateTaskPayload } from '../../api/task';
import type { AssignableUser } from '../../api/users';

interface PropertyEditsInput {
  task: Task;
  canAssign: boolean;
  canReassign: boolean;
  allUsers: AssignableUser[] | undefined;
  onUpdate: (payload: UpdateTaskPayload) => void;
  onChangeDepartment: (departmentId: string | null, alsoIn?: string[]) => void;
}

/** What changing a delegation's people, teams and due date means, whatever the fields look like. */
export const usePropertyEdits = ({ task, canAssign, canReassign, allUsers, onUpdate, onChangeDepartment }: PropertyEditsInput) => {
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
  const departmentOf = (id: string) => peoplePool.find((u) => u.id === id)?.departmentId ?? null;

  const changePeople = (ids: string[]) => onUpdate({ assigneeId: ids[0] ?? null, additionalAssigneeIds: ids.slice(1) });

  const changeDepartments = (ids: string[]) => {
    const [primary = '', ...extras] = ids;
    const dropped = extraDepartmentIds.filter((d) => d !== primary && !extras.includes(d));
    setExtraDepartmentIds(extras);
    if (dropped.length) {
      const keep = selectedIds.filter((id) => !dropped.includes(departmentOf(id) ?? ''));
      if (keep.length !== selectedIds.length) changePeople(keep);
    }
    if (primary !== (task.departmentId ?? '')) {
      if (primary && scopeDepartmentIds.includes(primary)) onUpdate({ departmentId: primary });
      else onChangeDepartment(primary || null, extras);
    }
  };

  const saveDue = (due: Date | null) => {
    if (!due) { onUpdate({ startDate: null, dueDate: null }); return; }
    const start = task.startDate && new Date(task.startDate) <= due ? task.startDate : null;
    onUpdate({ startDate: start, dueDate: (due.getHours() || due.getMinutes() ? due : endOfDay(due)).toISOString() });
  };

  return {
    selectedIds,
    scopeDepartmentIds,
    pickerUsers,
    peopleCount: (departmentId: string) => selectedIds.filter((id) => departmentOf(id) === departmentId).length,
    changePeople,
    changeDepartments,
    saveDue,
  };
};

/** The labels on a delegation, ticked at once and saved behind. */
export const useLabelEdits = (task: Task, onUpdate: (payload: UpdateTaskPayload) => void) => {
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
  return { known, ids, change: (next: string[]) => { setIds(next); onUpdate({ tagIds: next }); } };
};
