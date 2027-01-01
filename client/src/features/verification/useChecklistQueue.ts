import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import type { Role } from '../../api/auth';
import { checklistInstanceApi, type ChecklistInstance } from '../../api/checklistInstances';
import type { Department } from '../../api/departments';
import { departmentLabelBeside } from '../departments/departmentOptions';
import { handleQueryRetry } from '../../lib/queryHelpers';
import { formatPeriodSpan } from '../checklist/checklistDisplay';
import { useDepartmentsQuery, useStoresQuery, useAssignableUsersQuery } from '../tickets/hook';
import { isMultiDay, reviewDayOf } from './checklistSections';
import { UNASSIGNED, computeRisk, waitingSinceOf, type ChecklistRow } from './verificationModel';

const CHECKLIST_PAGE_SIZE = 50;
const STALE_MS = 30_000;
const AUTO_LOAD_PAGES = 10;

export const useNow = (): number => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
};

export const useChecklistQueueQuery = () => {
  const { token } = useAuth();
  return useInfiniteQuery({
    queryKey: ['checklist-instances', 'pending-verification', CHECKLIST_PAGE_SIZE],
    queryFn: ({ pageParam }) => checklistInstanceApi.getPendingVerification({ page: pageParam, limit: CHECKLIST_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.meta?.hasNext ? lastPage.meta.page + 1 : undefined),
    enabled: !!token,
    retry: handleQueryRetry,
    staleTime: STALE_MS,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
  });
};

/** What department heads have left waiting too long. Only a PC, who can't decide these, asks for them. */
export const useLateWithHeadQuery = () => {
  const { token, user } = useAuth();
  return useQuery({
    queryKey: ['checklist-instances', 'late-with-head'],
    queryFn: checklistInstanceApi.getLateWithHead,
    enabled: !!token && user?.role === 'PC',
    retry: handleQueryRetry,
    staleTime: STALE_MS,
    refetchOnWindowFocus: false,
  });
};

export const useAutoLoadPages = ({ data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage }: ReturnType<typeof useChecklistQueueQuery>) => {
  const loadedPages = data?.pages.length ?? 0;
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError && loadedPages < AUTO_LOAD_PAGES) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, loadedPages, fetchNextPage]);
};

export interface QueueLookups {
  stores: { id: string; name: string }[];
  departments: Pick<Department, 'id' | 'name' | 'shortName' | 'storeId' | 'parentId'>[];
  people: { id: string; name: string; departmentId: string | null; role: Role; occupation?: string | null }[];
}

export const useQueueLookups = (): QueueLookups => {
  const { data: storesData } = useStoresQuery();
  const { data: departmentsData } = useDepartmentsQuery();
  const { data: peopleData } = useAssignableUsersQuery();
  const stores = useMemo(
    () => [...(storesData ?? [])].map((s) => ({ id: s.id, name: s.name })).sort((a, b) => a.name.localeCompare(b.name)),
    [storesData],
  );
  const departments = useMemo(
    () => [...(departmentsData ?? [])].map(({ id, name, shortName, storeId, parentId }) => ({ id, name, shortName, storeId, parentId })).sort((a, b) => a.name.localeCompare(b.name)),
    [departmentsData],
  );
  const people = useMemo(
    () => (peopleData ?? [])
      .map((p) => ({ id: p.id, name: `${p.firstName}${p.lastName ? ` ${p.lastName}` : ''}`, departmentId: p.departmentId, role: p.role, occupation: p.occupation }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    [peopleData],
  );
  return useMemo(() => ({ stores, departments, people }), [stores, departments, people]);
};

export const useChecklistRows = (instances: ChecklistInstance[], lookups: QueueLookups): ChecklistRow[] =>
  useMemo(() => {
    const storeById = new Map(lookups.stores.map((s) => [s.id, s.name]));
    const deptById = new Map(lookups.departments.map((d) => [d.id, d]));
    const personById = new Map(lookups.people.map((p) => [p.id, p]));
    return instances.map((instance): ChecklistRow => {
      const assignees = instance.assigneeIds.map((id) => personById.get(id)).filter((p): p is NonNullable<typeof p> => !!p);
      const deptIds = [...new Set(assignees.map((p) => p.departmentId).filter((d): d is string => !!d))];
      const storeName = storeById.get(instance.storeId) ?? null;
      const assigneeNames = assignees.map((p) => p.name);
      const deptName = deptIds.length
        ? deptIds.map((id) => {
          const department = deptById.get(id);
          return department ? departmentLabelBeside(department, instance.storeId) : 'Unknown department';
        }).join(', ')
        : 'No department';
      return {
        id: instance.id,
        instance,
        risk: computeRisk(instance),
        waitingSince: waitingSinceOf(instance),
        dayKey: reviewDayOf(instance),
        periodText: formatPeriodSpan(instance, true),
        multiDay: isMultiDay(instance),
        deptIds: deptIds.length ? deptIds : [UNASSIGNED],
        deptName,
        storeName,
        assigneeNames,
        headName: (instance.hodApprovedBy && personById.get(instance.hodApprovedBy)?.name) || null,
        haystack: [instance.title, deptName, storeName, instance.submittedByName, ...assigneeNames].filter(Boolean).join(' ').toLowerCase(),
      };
    });
  }, [instances, lookups]);
