import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PageBackButton } from '../../components';
import { CreateButton } from '../../components/createButton';
import { TaskTeamStrip } from './TaskTeamStrip';
import { WaitingForMe } from './WaitingForMe';
import { isHeadRole } from '../../lib/departmentHead';
import { useSearchParams } from "react-router";
import { readKept, writeKept } from "../../lib/keptForm";
import { toast } from "sonner";
import { MessageSquareText, Save, Inbox, Plus, FileSpreadsheet, Layers, UserCheck, PenLine } from "lucide-react";
import { Skeleton, Fab, ViewToggle, EmptyState, InlineError, Button, SearchField, AppliedFilters, type AppliedFilter, type ViewTab } from "../../components";
import { useDebouncedValue } from "../../lib/useDebouncedValue";
import { TableSkeleton } from "../../components/dataTable";
import { CreatedRangeBanner, CreatedRangePicker, ScoreDrillBanner } from "../../components/createdRangeBanner";
import { useCreatedRange } from "../../lib/createdRange";
import { taskMatchesDrill, useScoreDrill } from "../../lib/scoreDrill";
import { ExportDialog } from "../reports";
import { useQueryClient } from "@tanstack/react-query";
import { useTasksQuery, useTasksMetaQuery, useTasksPagedQuery, useAssignableUsersQuery, taskDetailQueryOptions, type PagedTaskQuery } from "./hook";
import { useTagsQuery } from "../tags/hook";
import { useDepartmentsQuery, useStoresQuery } from "../tickets/hook";
import type { Task } from '../../api/task';
import { TaskForm } from "./TaskForm";
import { TaskDetail } from "./TaskDetail";
import { TaskBoard } from "./TaskBoard";
import { TaskListView } from "./TaskListView";
import { TaskTable } from "./TaskTable";
import { TaskTimeline } from "./TaskTimeline";
import { groupTasksByDay } from "./taskDayGroups";
import { TASK_VIEWS, TASK_VIEW_LABEL, TASK_VIEW_ICON, defaultTaskView, isTaskViewKey, type TaskViewKey } from "./taskViews";
import { useIsMobile, useIsPhone } from "../../lib/useMediaQuery";
import { PhoneTaskList } from "./phone/PhoneTaskList";
import { PhoneListSkeleton } from "./phone/PhoneListRow";
import { PhoneListToolbar } from "./phone/PhoneListToolbar";
import { PHONE_PAGE_TINT } from "./phone/phoneTaskDisplay";
import { SmartTaskModal } from "./SmartTaskModal";
import { TaskBulkImportModal } from "./bulkImport/TaskBulkImportModal";
import { TaskOptionsDialog } from "./TaskOptionsDialog";
import { PhoneScopeSwitch } from "../../components/phoneScopeSwitch/PhoneScopeSwitch";
import { TaskQuickStats, type QuickFilterKey } from "./TaskQuickStats";
import { type BoardGroupBy } from "./taskBoardGroups";
import { CATEGORY_PREDICATES, SORT_COMPARATORS, TASK_STATUS_FILTER_KEYS, isOverdueTask, type CategoryFilterKey, type TaskScopeKey, type TaskSortKey, type TaskFilters } from "./taskFilters";
import { STATUS_LABEL, PRIORITY_MAP, idStartOf } from "./taskDisplay";
import { useCardFieldVisibility, taskAssigneeIds } from "./cardFields";
import { useAuth } from "../../context/AuthContext";
import { OWN_SCOPE_ROLES } from "../../api/auth";
import { useNotificationsQuery, useMarkNotificationReadMutation } from "../notifications/hooks";
import { readQuickFilterParam } from "../../lib/readQuickFilterParam";
import { WORK_GRID_CLASS } from '../../components/workCard';
import { useViewSwap } from '@/lib/useViewSwap';
import { useTabSlide } from '@/lib/useTabSlide';
import { cn } from '@/lib/utils';
import { CARD_CLASS } from '@/components/card';

const TASK_SCOPES: readonly TaskScopeKey[] = ['all', 'mine', 'byMe'];

const QUICK_FILTER_VALUES = ["pending", "completed", "due", "delayed"] as const;

const PHONE_TABS: { value: TaskScopeKey; label: string }[] = [
  { value: 'mine', label: 'My own' },
  { value: 'byMe', label: 'By me' },
  { value: 'all', label: 'All' },
];

const VIEW_TABS: ViewTab<TaskViewKey>[] = TASK_VIEWS.map((key) => ({
  key,
  label: TASK_VIEW_LABEL[key],
  icon: TASK_VIEW_ICON[key],
  mobileHidden: key !== 'list',
}));

interface TaskListProps {
  userId?: string;
  /** Sits in the toolbar beside the search box, such as a person picker. */
  toolbarExtra?: ReactNode;
  lockCategory?: CategoryFilterKey;
  title?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}

const isLiveTask = (t: Task) => !t.awaitingHeadApproval && !t.declinedAt && t.status !== 'draft';
const isActiveTask = (t: Task) => isLiveTask(t) && t.status !== 'done' && t.status !== 'pending_approval';

const QUICK_FILTER_PREDICATES: Record<QuickFilterKey, (t: Task) => boolean> = {
  pending: isActiveTask,
  completed: (t) => isLiveTask(t) && (t.status === 'done' || t.status === 'pending_approval'),
  due: (t) => isActiveTask(t) && !isOverdueTask(t),
  delayed: isOverdueTask,
};

const DEFAULT_FILTERS: TaskFilters = { category: 'all', status: 'all', priority: [], storeId: '', departmentId: '', assigneeIds: [], raisedByIds: [], tagIds: [] };

const URL_TRACKED_DEFAULTS: Pick<TaskFilters, 'category' | 'status' | 'storeId' | 'departmentId' | 'assigneeIds' | 'raisedByIds' | 'tagIds'> = {
  category: 'all', status: 'all', storeId: '', departmentId: '', assigneeIds: [], raisedByIds: [], tagIds: [],
};

const filtersFromUrl = (searchParams: URLSearchParams): Partial<TaskFilters> => {
  const fromUrl: Partial<TaskFilters> = {};
  const category = searchParams.get('category');
  const status = searchParams.get('status');
  const storeId = searchParams.get('storeId');
  const departmentId = searchParams.get('departmentId');
  const assigneeIds = searchParams.get('assigneeIds');
  const raisedByIds = searchParams.get('raisedByIds');
  if (category && Object.hasOwn(CATEGORY_PREDICATES, category)) fromUrl.category = category as CategoryFilterKey;
  if (status && (TASK_STATUS_FILTER_KEYS as readonly string[]).includes(status)) fromUrl.status = status as Task['status'];
  if (storeId) fromUrl.storeId = storeId;
  if (departmentId) fromUrl.departmentId = departmentId;
  if (assigneeIds) fromUrl.assigneeIds = assigneeIds.split(',');
  if (raisedByIds) fromUrl.raisedByIds = raisedByIds.split(',');
  const tagIds = searchParams.get('tagIds');
  if (tagIds) fromUrl.tagIds = tagIds.split(',');
  return fromUrl;
};

const filtersStorageKey = (userId?: string, lockCategory?: CategoryFilterKey) =>
  `task-filters:${userId ?? 'anon'}${lockCategory ? `:${lockCategory}` : ''}`;

const readSavedFilters = (userId?: string, lockCategory?: CategoryFilterKey): Partial<TaskFilters> | null => {
  try {
    const raw = localStorage.getItem(filtersStorageKey(userId, lockCategory));
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved.priority)) delete saved.priority;
    if (!Array.isArray(saved.assigneeIds)) delete saved.assigneeIds;
    if (!Array.isArray(saved.raisedByIds)) delete saved.raisedByIds;
    if (!Array.isArray(saved.tagIds)) delete saved.tagIds;
    if (saved.category !== undefined && !Object.hasOwn(CATEGORY_PREDICATES, saved.category)) delete saved.category;
    if (saved.status !== undefined && saved.status !== 'all' && !(TASK_STATUS_FILTER_KEYS as readonly string[]).includes(saved.status)) delete saved.status;
    return saved;
  } catch {
    return null;
  }
};

export const TaskList = ({ userId, toolbarExtra, lockCategory, title, emptyTitle, emptyDescription }: TaskListProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const isPhone = useIsPhone();
  const isVerifier = user?.role === "PC" || user?.role === "ADMIN";
  const ownScopeOnly = !!user && OWN_SCOPE_ROLES.includes(user.role);
  const [searchParams, setSearchParams] = useSearchParams();
  const [showSmartModal, setShowSmartModal] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [selected, setSelected] = useState<{ task: Task; mode: 'view' | 'edit' } | null>(null);

  const withLock = useCallback(
    (f: TaskFilters): TaskFilters => (lockCategory ? { ...f, category: lockCategory } : f),
    [lockCategory],
  );

  const [filters, setFilters] = useState<TaskFilters>(() => {
    const fromUrl = filtersFromUrl(searchParams);
    if (Object.keys(fromUrl).length) return withLock({ ...DEFAULT_FILTERS, ...fromUrl });

    const saved = readSavedFilters(user?.id, lockCategory);
    return withLock(saved ? { ...DEFAULT_FILTERS, ...saved } : DEFAULT_FILTERS);
  });

  const { data: tags } = useTagsQuery();
  const { data: assignableUsers } = useAssignableUsersQuery();
  const { data: departments } = useDepartmentsQuery();
  const { data: stores } = useStoresQuery();
  const { data: notifications } = useNotificationsQuery();
  const markNotificationRead = useMarkNotificationReadMutation();

  const unreadAssignmentByTaskId = useMemo(
    () => new Map(
      (notifications ?? [])
        .filter(n => n.type === 'TASK_ASSIGNED' && !n.isRead && n.taskId)
        .map(n => [n.taskId as string, n.id]),
    ),
    [notifications],
  );

  const newlyAssignedTaskIds = useMemo(
    () => new Set(unreadAssignmentByTaskId.keys()),
    [unreadAssignmentByTaskId],
  );

  const openCreateForm = useCallback(() => setShowForm(true), []);

  const handleOpen = useCallback((task: Task, mode: 'view' | 'edit' = 'view') => {
    setSelected({ task, mode });
    const notificationId = unreadAssignmentByTaskId.get(task.id);
    if (notificationId) markNotificationRead.mutate(notificationId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unreadAssignmentByTaskId]);

  useEffect(() => {
    if (!searchParams.get('create')) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShowForm(true);
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.delete('create');
      return next;
    }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const isFirstFiltersRun = useRef(true);
  useEffect(() => {
    if (isFirstFiltersRun.current) {
      isFirstFiltersRun.current = false;
      return;
    }
    const fromUrl = filtersFromUrl(searchParams);
    const source = Object.keys(fromUrl).length ? fromUrl : readSavedFilters(user?.id, lockCategory) ?? {};
    setFilters(prev => withLock({ ...prev, ...URL_TRACKED_DEFAULTS, ...source }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const keptViewKey = `tasks-view:${user?.id ?? 'anon'}:${lockCategory ?? 'all'}`;
  const [restored] = useState(() => readKept<{ view?: string; sort?: TaskSortKey; boardGroupBy?: BoardGroupBy }>(keptViewKey));
  const [sort, setSort] = useState<TaskSortKey>(restored?.sort ?? (isPhone ? 'dueDate' : 'createdAt'));
  const [boardGroupBy, setBoardGroupBy] = useState<BoardGroupBy>(restored?.boardGroupBy ?? 'status');

  const [view, setView] = useState<TaskViewKey>(() => {
    const fromUrl = searchParams.get('view');
    if (isTaskViewKey(fromUrl)) return fromUrl;
    return isTaskViewKey(restored?.view ?? null) ? (restored?.view as TaskViewKey) : defaultTaskView(isMobile);
  });

  useEffect(() => {
    writeKept(keptViewKey, { view, sort, boardGroupBy });
  }, [keptViewKey, view, sort, boardGroupBy]);

  const changeView = (next: TaskViewKey) => {
    setView(next);
    setSearchParams(prev => {
      const params = new URLSearchParams(prev);
      if (next === defaultTaskView(isMobile)) params.delete('view');
      else params.set('view', next);
      return params;
    }, { replace: true });
  };
  const { stageRef, swapView } = useViewSwap(view, changeView);

  const [quickFilter, setQuickFilter] = useState<QuickFilterKey | null>(
    () => readQuickFilterParam(searchParams, QUICK_FILTER_VALUES),
  );

  const { visibility: fieldVisibility, toggle: toggleField } = useCardFieldVisibility();

  const syncFiltersToUrl = (next: TaskFilters) => {
    setSearchParams(prev => {
      const params = new URLSearchParams(prev);
      if (lockCategory) {
        params.delete('category');
      } else if (next.category !== 'all') params.set('category', next.category); else params.delete('category');
      if (next.status !== 'all') params.set('status', next.status); else params.delete('status');
      if (next.storeId) params.set('storeId', next.storeId); else params.delete('storeId');
      if (next.departmentId) params.set('departmentId', next.departmentId); else params.delete('departmentId');
      if (next.assigneeIds.length) params.set('assigneeIds', next.assigneeIds.join(',')); else params.delete('assigneeIds');
      if (next.raisedByIds.length) params.set('raisedByIds', next.raisedByIds.join(',')); else params.delete('raisedByIds');
      if (next.tagIds.length) params.set('tagIds', next.tagIds.join(',')); else params.delete('tagIds');
      return params;
    }, { replace: true });
  };

  const persistFiltersIfSaved = (next: TaskFilters) => {
    try {
      const key = filtersStorageKey(user?.id, lockCategory);
      if (localStorage.getItem(key) !== null) {
        localStorage.setItem(key, JSON.stringify(next));
      }
    } catch {
    }
  };

  const departmentStoreId = useMemo(
    () => new Map((departments ?? []).map(d => [d.id, d.storeId])),
    [departments],
  );
  const updateFilters = (patch: Partial<TaskFilters>) => {
    const next = withLock({ ...filters, ...patch });
    if (patch.storeId !== undefined && next.departmentId && next.storeId
      && departmentStoreId.get(next.departmentId) !== next.storeId) {
      next.departmentId = '';
    }
    setFilters(next);
    syncFiltersToUrl(next);
    persistFiltersIfSaved(next);
  };

  const clearFilters = () => {
    const next = withLock(DEFAULT_FILTERS);
    setFilters(next);
    syncFiltersToUrl(next);
    persistFiltersIfSaved(next);
    setQuickFilter(null);
    setScopeKey('all');
    setSearch('');
  };

  const toggleQuickFilter = (key: QuickFilterKey) => {
    setQuickFilter((prev) => (prev === key ? null : key));
  };

  const [scopeKey, setScopeKey] = useState<TaskScopeKey>(() => {
    if (!user) return 'all';
    if (filters.assigneeIds.length === 1 && filters.assigneeIds[0] === user.id) return 'mine';
    if (filters.raisedByIds.length === 1 && filters.raisedByIds[0] === user.id) return 'byMe';
    return 'all';
  });
  const isAssignedToMe = !!user && scopeKey === 'mine';
  const isAssignedByMe = !!user && scopeKey === 'byMe';
  const scope: { value: TaskScopeKey; onChange: (next: TaskScopeKey) => void } | undefined = !userId && user ? {
    value: scopeKey,
    onChange: (next) => {
      setScopeKey(next);
      const selfAssignee = filters.assigneeIds.length === 1 && filters.assigneeIds[0] === user.id;
      const selfRaiser = filters.raisedByIds.length === 1 && filters.raisedByIds[0] === user.id;
      if (selfAssignee || selfRaiser) {
        updateFilters({ ...(selfAssignee ? { assigneeIds: [] } : {}), ...(selfRaiser ? { raisedByIds: [] } : {}) });
      }
    },
  } : undefined;
  useTabSlide(stageRef, TASK_SCOPES.indexOf(scope?.value ?? 'all'));

  const saveFilters = () => {
    try {
      localStorage.setItem(filtersStorageKey(user?.id, lockCategory), JSON.stringify(filters));
      toast.success('Filter saved');
    } catch {
      toast.error('Could not save filter');
    }
  };

  const departmentNames = useMemo(
    () => new Map((departments ?? []).map(d => [d.id, d.name])),
    [departments],
  );
  const tagNames = useMemo(
    () => new Map((tags ?? []).map(t => [t.id, t.name])),
    [tags],
  );
  const storeOptions = useMemo(
    () => (stores ?? []).filter(s => s.isActive).map(s => ({ id: s.id, name: s.name })),
    [stores],
  );

  const departmentOptions = useMemo(
    () => (departments ?? [])
      .filter(d => d.isActive && (!filters.storeId || d.storeId === filters.storeId))
      .map(d => ({ id: d.id, name: d.name })),
    [departments, filters.storeId],
  );

  const [search, setSearch] = useState(() => searchParams.get('q') ?? '');
  const debouncedSearch = useDebouncedValue(search, 300);
  const searchTerm = debouncedSearch.trim();
  useEffect(() => {
    if ((searchParams.get('q') ?? '') === searchTerm) return;
    setSearchParams(prev => {
      const params = new URLSearchParams(prev);
      if (searchTerm) params.set('q', searchTerm); else params.delete('q');
      return params;
    }, { replace: true });
  }, [searchTerm, searchParams, setSearchParams]);

  const mineOnly = searchParams.get('mine') === '1';
  const createdRange = useCreatedRange();
  const scoreDrill = useScoreDrill(false);

  const paged = view === 'list' || view === 'table';
  const dueSla = scoreDrill.sla === 'not_done' || scoreDrill.sla === 'done_late' ? scoreDrill.sla : undefined;
  const serverQuery = useMemo<PagedTaskQuery>(() => ({
    userId,
    sort,
    bucket: quickFilter ?? undefined,
    category: filters.category === 'all' ? undefined : filters.category,
    status: filters.status === 'all' ? undefined : filters.status,
    priority: filters.priority.length ? filters.priority : undefined,
    departmentId: filters.departmentId || undefined,
    storeId: filters.storeId || undefined,
    assigneeIds: filters.assigneeIds.length ? filters.assigneeIds : undefined,
    raisedByIds: filters.raisedByIds.length ? filters.raisedByIds : undefined,
    tagIds: filters.tagIds.length ? filters.tagIds : undefined,
    mine: mineOnly || undefined,
    handledBy: isAssignedToMe ? 'assignee' : isAssignedByMe ? 'creator' : undefined,
    createdFrom: createdRange.range?.from,
    createdTo: createdRange.range?.to,
    dueFrom: scoreDrill.due?.from,
    dueTo: scoreDrill.due?.to,
    sla: dueSla,
    search: searchTerm || undefined,
  }), [userId, sort, quickFilter, filters, mineOnly, isAssignedToMe, isAssignedByMe, createdRange.range, scoreDrill.due, dueSla, searchTerm]);

  const fullQuery = useTasksQuery(userId, !paged, filters.tagIds);
  const { data: listMeta } = useTasksMetaQuery(userId, !paged, filters.tagIds);
  const pagedQuery = useTasksPagedQuery(serverQuery, paged);
  const tasks = fullQuery.data;
  const pagedTasks = pagedQuery.data?.tasks;
  const pagedMeta = pagedQuery.data?.meta;
  const loadedTasks = paged ? pagedTasks : tasks;
  const assigneeNames = useMemo(() => {
    const names = new Map<string, string>();
    const fullName = (p: { firstName: string; lastName?: string | null }) => `${p.firstName} ${p.lastName ?? ''}`.trim();
    for (const t of loadedTasks ?? []) {
      if (t.raisedBy) names.set(t.raisedBy.id, fullName(t.raisedBy));
      if (t.assigneePerson) names.set(t.assigneePerson.id, fullName(t.assigneePerson));
      for (const p of t.additionalAssigneePeople ?? []) names.set(p.id, fullName(p));
    }
    for (const u of assignableUsers ?? []) names.set(u.id, fullName(u));
    return names;
  }, [assignableUsers, loadedTasks]);
  const isPending = paged ? pagedQuery.isPending : fullQuery.isPending;
  const isError = paged ? pagedQuery.isError : fullQuery.isError;
  const refetchTasks = paged ? pagedQuery.refetch : fullQuery.refetch;

  useEffect(() => {
    const openId = searchParams.get('open');
    if (!openId || !loadedTasks) return;
    const match = loadedTasks.find(t => t.id === openId);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (match) handleOpen(match);
    else {
      queryClient.fetchQuery(taskDetailQueryOptions(openId))
        .then((task) => handleOpen(task))
        .catch(() => toast.error("Couldn't open that delegation. It may have been deleted."));
    }
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.delete('open');
      return next;
    }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, loadedTasks]);

  const mineFiltered = useMemo(() => {
    const everything = tasks ?? [];
    const mine = !mineOnly || !user
      ? everything
      : everything.filter(t => t.userId === user.id || t.assigneeId === user.id || t.additionalAssigneeIds.includes(user.id));
    const created = createdRange.range ? mine.filter(t => createdRange.matches(t.createdAt)) : mine;
    return scoreDrill.active ? created.filter(t => taskMatchesDrill(scoreDrill, t)) : created;
  }, [tasks, mineOnly, user, createdRange, scoreDrill]);

  const scopeFiltered = useMemo(() => {
    const inStore = !filters.storeId
      ? mineFiltered
      : mineFiltered.filter(t => !!t.departmentId && departmentStoreId.get(t.departmentId) === filters.storeId);
    if (!user) return inStore;
    if (isAssignedToMe) return inStore.filter(t => taskAssigneeIds(t).includes(user.id));
    if (isAssignedByMe) return inStore.filter(t => t.userId === user.id);
    return inStore;
  }, [mineFiltered, filters.storeId, departmentStoreId, user, isAssignedToMe, isAssignedByMe]);

  const optionFiltered = useMemo(() => {
    const categoryFiltered = scopeFiltered.filter(CATEGORY_PREDICATES[filters.category]);
    const priorityFiltered = filters.priority.length === 0 ? categoryFiltered : categoryFiltered.filter(t => filters.priority.includes(t.priority));
    const departmentFiltered = filters.departmentId ? priorityFiltered.filter(t => t.departmentId === filters.departmentId) : priorityFiltered;
    const assigneeFiltered = filters.assigneeIds.length === 0
      ? departmentFiltered
      : departmentFiltered.filter(t => taskAssigneeIds(t).some(id => filters.assigneeIds.includes(id)));
    const raisedByFiltered = filters.raisedByIds.length === 0
      ? assigneeFiltered
      : assigneeFiltered.filter(t => filters.raisedByIds.includes(t.userId));
    const statusFiltered = filters.status === 'all' ? raisedByFiltered : raisedByFiltered.filter(t => t.status === filters.status);
    const query = searchTerm.toLowerCase();
    const idStart = idStartOf(query);
    return query
      ? statusFiltered.filter(t => (!!idStart && t.id.startsWith(idStart)) || t.title.toLowerCase().includes(query) || (t.description ?? '').toLowerCase().includes(query))
      : statusFiltered;
  }, [scopeFiltered, filters, searchTerm]);

  const filtered = useMemo(
    () => (quickFilter ? optionFiltered.filter(QUICK_FILTER_PREDICATES[quickFilter]) : optionFiltered),
    [optionFiltered, quickFilter],
  );

  const quickCounts = {
    pending: optionFiltered.filter(QUICK_FILTER_PREDICATES.pending).length,
    completed: optionFiltered.filter(QUICK_FILTER_PREDICATES.completed).length,
    due: optionFiltered.filter(QUICK_FILTER_PREDICATES.due).length,
    delayed: optionFiltered.filter(QUICK_FILTER_PREDICATES.delayed).length,
  };

  const localSorted = useMemo(() => [...filtered].sort(SORT_COMPARATORS[sort]), [filtered, sort]);
  const sorted = paged ? (pagedTasks ?? []) : localSorted;
  const dayGroups = useMemo(() => (paged && pagedTasks ? groupTasksByDay(pagedTasks, sort) : null), [paged, pagedTasks, sort]);
  const shownQuickCounts = paged && pagedMeta?.counts
    ? { pending: pagedMeta.counts.pending, completed: pagedMeta.counts.completed, due: pagedMeta.counts.due, delayed: pagedMeta.counts.delayed }
    : quickCounts;
  const scopeTotal = paged ? pagedMeta?.counts?.scope ?? 0 : scopeFiltered.length;
  const resultTotal = paged ? pagedMeta?.total ?? 0 : localSorted.length;
  const loadedRemaining = paged && pagedMeta ? Math.max(0, pagedMeta.total - sorted.length) : 0;

  const activeChips: (AppliedFilter & { scope?: boolean })[] = [
    ...(filters.status !== 'all' ? [{ key: 'status', label: `Status: ${STATUS_LABEL[filters.status]}`, onRemove: () => updateFilters({ status: 'all' }) }] : []),
    ...(!lockCategory && filters.category !== 'all' ? [{ key: 'category', label: `Kind: ${filters.category === 'task' ? 'Direct task' : filters.category === 'issue' ? 'Issues' : filters.category === 'work' ? 'Delegations and tasks' : 'Delegations'}`, onRemove: () => updateFilters({ category: 'all' }) }] : []),
    ...(filters.priority.length > 0 ? [{
      key: 'priority',
      label: `Priority: ${filters.priority.map(p => PRIORITY_MAP[p].label).join(', ')}`,
      onRemove: () => updateFilters({ priority: [] }),
    }] : []),
    ...(filters.storeId ? [{
      key: 'storeId',
      label: `Store: ${storeOptions.find(s => s.id === filters.storeId)?.name ?? 'Unknown'}`,
      onRemove: () => updateFilters({ storeId: '' }),
    }] : []),
    ...(filters.departmentId ? [{
      key: 'departmentId',
      label: `Department: ${departmentNames.get(filters.departmentId) ?? 'Unknown'}`,
      onRemove: () => updateFilters({ departmentId: '' }),
    }] : []),
    ...(filters.assigneeIds.length > 0 ? [{
      key: 'assigneeIds',
      label: filters.assigneeIds.length === 1
        ? `Given to: ${assigneeNames.get(filters.assigneeIds[0]) ?? 'Unknown'}`
        : `Given to: ${filters.assigneeIds.length} people`,
      onRemove: () => updateFilters({ assigneeIds: [] }),
      scope: isAssignedToMe && !!user && filters.assigneeIds.length === 1 && filters.assigneeIds[0] === user.id,
    }] : []),
    ...(filters.raisedByIds.length > 0 ? [{
      key: 'raisedByIds',
      label: filters.raisedByIds.length === 1
        ? `Given by: ${assigneeNames.get(filters.raisedByIds[0]) ?? 'Unknown'}`
        : `Given by: ${filters.raisedByIds.length} people`,
      onRemove: () => updateFilters({ raisedByIds: [] }),
      scope: isAssignedByMe && !!user && filters.raisedByIds.length === 1 && filters.raisedByIds[0] === user.id,
    }] : []),
    ...(filters.tagIds.length > 0 ? [{
      key: 'tagIds',
      label: filters.tagIds.length <= 2
        ? `Labels: ${filters.tagIds.map(id => tagNames.get(id) ?? 'Unknown').join(', ')}`
        : `Labels: ${filters.tagIds.length}`,
      onRemove: () => updateFilters({ tagIds: [] }),
    }] : []),
  ];

  const filterChips = activeChips.filter((chip) => !chip.scope);
  const activeCount = filterChips.length;
  // A phone keeps the search field open while there is a search, so the chip would say it twice.
  const shownChips = searchTerm && !isPhone
    ? [{ key: 'search', label: `Search: ${searchTerm}`, onRemove: () => setSearch('') }, ...filterChips]
    : filterChips;

  const isEmpty = sorted.length === 0;
  const isFiltered = activeCount > 0 || quickFilter !== null || isAssignedToMe || isAssignedByMe || !!searchTerm;

  const headerActions = (
    <>
            <div className={ownScopeOnly ? 'hidden sm:contents' : 'contents'}>
            <TaskOptionsDialog
              isOpen={showOptions}
              setIsOpen={setShowOptions}
              filters={filters}
              onChange={updateFilters}
              onClearAll={clearFilters}
              activeCount={activeCount}
              sort={sort}
              onSortChange={setSort}
              storeOptions={storeOptions}
              departmentOptions={ownScopeOnly ? [] : departmentOptions}
              view={view}
              groupBy={boardGroupBy}
              onGroupByChange={setBoardGroupBy}
              fieldVisibility={fieldVisibility}
              onToggleField={toggleField}
              assignableUsers={ownScopeOnly ? undefined : assignableUsers}
              tags={tags}
              canExport={isVerifier}
              onExport={() => setShowExport(true)}
              hideCategory={!!lockCategory}
              resultCount={resultTotal}
              totalCount={scopeTotal}
            />
            </div>
            {!userId && (
              <>
                <CreateButton
                  label="New delegation"
                  onClick={() => setShowForm(true)}
                  className="hidden md:inline-flex"
                  menu={isVerifier ? [
                    { key: 'smart', label: 'Smart add', hint: 'Type it in plain words, the form fills itself', icon: MessageSquareText, tone: 'bg-status-verify', onSelect: () => setShowSmartModal(true) },
                    { key: 'bulk', label: 'Bulk import', hint: 'Add many from an Excel or CSV file', icon: FileSpreadsheet, tone: 'bg-success-strong', onSelect: () => setShowBulkImport(true) },
                  ] : undefined}
                />

                {/* One floating button: verifiers tap it to pick between the three ways to create. */}
                <Fab
                  sheetTitle="Create"
                  aria-label="Create a delegation"
                  actions={[
                    { key: 'new', label: 'New delegation', description: 'Give someone a piece of work', icon: Plus, onClick: () => setShowForm(true) },
                    ...(isVerifier ? [
                      { key: 'smart', label: 'Smart add', description: 'Type or say it, the details fill in', icon: MessageSquareText, tone: 'bg-status-verify', onClick: () => setShowSmartModal(true) },
                      { key: 'bulk-import', label: 'Bulk import', description: 'Add many from an Excel or CSV file', icon: FileSpreadsheet, tone: 'bg-success-strong', onClick: () => setShowBulkImport(true) },
                    ] : []),
                  ]}
                />
              </>
            )}
    </>
  );

  const chipsRow = shownChips.length > 0 && (
    <div className="order-last flex min-w-0 basis-full flex-wrap items-center gap-2">
      <AppliedFilters items={shownChips} onClearAll={clearFilters} />
      {filterChips.length > 0 && (
        <Button variant="ghost" size="sm" onClick={saveFilters} title="Open delegations with these filters next time" className="pointer-coarse:h-11">
          <Save aria-hidden="true" />
          Save view
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-3 pt-2.5 max-sm:isolate max-sm:-mt-3.5 max-sm:pt-0 mx-auto w-full max-w-(--container-width) transition-all duration-300">
      {isPhone && <div aria-hidden="true" className={cn('fixed inset-0 -z-10', PHONE_PAGE_TINT)} />}
      <PageBackButton />
      <CreatedRangeBanner range={createdRange.range} onClear={createdRange.clear} noun="delegations" />
      <ScoreDrillBanner drill={scoreDrill} noun="delegations" />

      <div className="flex flex-col gap-3">
        <h1 className="sr-only">{title ?? 'Delegations'}</h1>

        {isPhone && (
          <PhoneListToolbar
            noun="delegations"
            scope={scope && { ...scope, tabs: PHONE_TABS }}
            search={search}
            onSearch={setSearch}
            actions={headerActions}
            extra={toolbarExtra}
            counts={shownQuickCounts}
            countsReady={loadedTasks !== undefined}
            quickFilter={quickFilter}
            onQuickFilter={toggleQuickFilter}
          />
        )}

        {/* A phone list opens with "Your turn", so this is only needed there while part of the list is still to load. */}
        {isHeadRole(user?.role) && (!isPhone || pagedQuery.hasNextPage) && <WaitingForMe />}
        {!isPhone && <TaskQuickStats
          counts={shownQuickCounts}
          active={quickFilter}
          onToggle={toggleQuickFilter}
          isLoading={isPending}
          error={isError && loadedTasks === undefined}
          onRetry={() => void refetchTasks()}
        />}

        {!userId && (user?.role === 'MANAGER' || user?.role === 'SENIOR') && (
          <TaskTeamStrip
            pickedId={filters.assigneeIds.length === 1 ? filters.assigneeIds[0] ?? null : null}
            onPick={(id) => updateFilters({ assigneeIds: id ? [id] : [] })}
          />
        )}

        {isPhone ? chipsRow : <div className="flex items-center gap-x-3 gap-y-2 flex-wrap">
          <div className="hidden sm:block">
            <ViewToggle iconOnly={!!toolbarExtra} tabs={VIEW_TABS} value={view} onChange={swapView} storageKey={`view:tasks:${user?.id ?? "anon"}`} />
          </div>

          <SearchField
            value={search}
            onChange={setSearch}
            label="Search delegations by title, description or ID"
            placeholder="Search by title or ID"
            className="order-1 sm:order-none sm:basis-48 lg:max-w-xs"
          />

          {toolbarExtra}

          {chipsRow}

          {listMeta?.loadingMore && (
            <span role="status" className="t-meta font-semibold tracking-tight text-text-muted tabular-nums">
              Showing {listMeta.limit} of {listMeta.total}. Loading the rest.
            </span>
          )}

          {listMeta?.hasNext && !listMeta.loadingMore && (
            <span className="t-meta font-semibold tracking-tight text-warning tabular-nums">
              Showing the newest {listMeta.limit} of {listMeta.total}. Counts above cover these only.
            </span>
          )}

        
          {scope && (
            <PhoneScopeSwitch
              options={[
                { value: 'all', label: user && (user.role === 'ADMIN' || user.role === 'PC') ? 'Overall' : 'All', icon: Layers },
                { value: 'mine', label: 'My own', icon: UserCheck },
                { value: 'byMe', label: 'By me', icon: PenLine },
              ]}
              value={scope.value}
              allValue="all"
              onChange={scope.onChange}
            />
          )}
          <div className={`order-2 sm:order-none items-center gap-2 shrink-0 ml-auto ${ownScopeOnly ? 'contents sm:flex' : 'flex'}`}>
            <CreatedRangePicker createdRange={createdRange} className="hidden sm:inline-flex" />
            {headerActions}
          </div>
        </div>}
      </div>

      {isPending && isPhone && <PhoneListSkeleton label="Loading delegations" />}

      {isError && (
        <InlineError message="We couldn't load your delegations. Check your connection and try again." onRetry={() => void refetchTasks()} />
      )}

      {!isPending && !isError && isEmpty && (
        <EmptyState
          icon={Inbox}
          size="compact"
          title={isFiltered && filterChips.length === 0 && quickFilter === null
            ? (isAssignedToMe ? 'Nothing assigned to you' : 'You have not created any delegations')
            : isFiltered ? 'No delegations match these filters' : (emptyTitle ?? (isMobile ? 'Nothing here yet' : 'No delegations yet'))}
          description={isMobile ? undefined : isFiltered
            ? 'Clear the filters to see everything again.'
            : (emptyDescription ?? 'Delegations given to you or by you show up here.')}
          action={isFiltered ? { label: 'Clear filters', onClick: clearFilters } : undefined}
        />
      )}

    
      <div ref={stageRef} className="relative empty:hidden">
        {isPending && (view === 'table' || view === 'timeline') && (
          <div className="hidden sm:block">
            <TableSkeleton label="Loading delegations" />
          </div>
        )}
        {isPending && !isPhone && view === 'list' && (
          <ul className={WORK_GRID_CLASS} role="status" aria-label="Loading delegations">
            {Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className={cn(CARD_CLASS, 'flex flex-col gap-3 p-3')}>
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-3/4 rounded-md" />
                  <Skeleton className="h-3 w-1/2 rounded-md" />
                </div>
                <div className="flex gap-3">
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
              </li>
            ))}
          </ul>
        )}
        {isPending && view === 'board' && (
          <div className="hidden sm:grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 items-start" role="status" aria-label="Loading delegations">
            {Array.from({ length: 4 }).map((_, col) => (
              <div key={col} className="flex flex-col gap-3 p-3 bg-surface-hover/30 border border-border/60 rounded-2xl">
                <div className="px-2 pt-2">
                  <Skeleton className="h-6 w-32 rounded-md" />
                </div>
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className={cn(CARD_CLASS, 'flex flex-col gap-3 p-3')}>
                    <Skeleton className="h-4 w-3/4 rounded-md" />
                    <Skeleton className="h-3 w-1/2 rounded-md" />
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {!isPending && !isError && !isEmpty && (
          <>
            {view === 'list' && isPhone && (
              <PhoneTaskList
                tasks={sorted}
                assigneeNames={assigneeNames}
                newlyAssignedTaskIds={newlyAssignedTaskIds}
                complete={!pagedQuery.hasNextPage}
                onOpen={handleOpen}
              />
            )}

            {view === 'list' && !isPhone && (
              <TaskListView
                groups={dayGroups}
                moreToLoad={!!pagedQuery.hasNextPage}
                tasks={sorted}
                departmentNames={departmentNames}
                assigneeNames={assigneeNames}
                onOpen={handleOpen}
                fields={fieldVisibility}
                newlyAssignedTaskIds={newlyAssignedTaskIds}
              />
            )}

            {view === 'table' && (
              <TaskTable
                groups={dayGroups}
                moreToLoad={!!pagedQuery.hasNextPage}
                tasks={sorted}
                assigneeNames={assigneeNames}
                departmentNames={departmentNames}
                onOpen={handleOpen}
                fields={fieldVisibility}
                newlyAssignedTaskIds={newlyAssignedTaskIds}
              />
            )}

            {view === 'timeline' && (
              <TaskTimeline
                tasks={sorted}
                assigneeNames={assigneeNames}
                departmentNames={departmentNames}
                onOpen={handleOpen}
                fields={fieldVisibility}
                newlyAssignedTaskIds={newlyAssignedTaskIds}
              />
            )}

            {view === 'board' && (
              <TaskBoard
                tasks={sorted}
                assigneeNames={assigneeNames}
                departmentNames={departmentNames}
                isVerifier={isVerifier}
                onOpen={handleOpen}
                onAddTask={openCreateForm}
                fields={fieldVisibility}
                newlyAssignedTaskIds={newlyAssignedTaskIds}
                isFiltered={isFiltered}
                groupBy={boardGroupBy}
              />
            )}
          </>
        )}
      </div>

      {!isPending && !isError && !isEmpty && (
        <div className="pb-12">
          {paged && pagedQuery.hasNextPage && (
            <div className="flex justify-center pt-4">
              <Button variant="outline" size="sm" isLoading={pagedQuery.isFetchingNextPage} onClick={() => { void pagedQuery.fetchNextPage(); }}>
                Load more ({loadedRemaining} remaining)
              </Button>
            </div>
          )}
        </div>
      )}

      
      {showForm && (
        <TaskForm
          onClose={() => setShowForm(false)}
        />
      )}
      {showSmartModal && <SmartTaskModal onClose={() => setShowSmartModal(false)} />}
      {showBulkImport && <TaskBulkImportModal onClose={() => setShowBulkImport(false)} />}
      {showExport && (
        <ExportDialog
          reportModule="tasks"
          title="Export Delegations"
          description="Download delegations by department: a summary, a week or month breakdown, and every delegation in the period."
          onClose={() => setShowExport(false)}
        />
      )}
      {selected && (
        <TaskDetail
          key={selected.task.id}
          task={selected.task}
          initialMode={selected.mode}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
};