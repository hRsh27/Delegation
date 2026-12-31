import { useCallback, useEffect } from 'react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import {
  ticketsBoardQueryOptions,
  storesQueryOptions,
  assignableUsersQueryOptions,
} from '../features/tickets/hook';
import { tasksListQueryOptions, assignableUsersAllQueryOptions } from '../features/tasks/hook';
import { eventsQueryOptions } from '../features/events/hook';
import { usersQueryOptions } from '../features/admin/hook';
import { todosQueryOptions } from '../features/todo/hook';
import { categoriesQueryOptions } from '../features/settings/hook';
import { tagsQueryOptions } from '../features/tags/hook';
import { departmentsQueryOptions } from './departmentsQuery';
import { preloadWhenIdle } from './preloadWhenIdle';
import * as pages from '../pages';

type Prefetcher = (queryClient: QueryClient) => void;

const PREFETCHERS: Record<string, Prefetcher> = {
  '/tickets': (qc) => {
      void qc.prefetchQuery(departmentsQueryOptions());
    void qc.prefetchQuery(storesQueryOptions());
    void qc.prefetchQuery(assignableUsersQueryOptions());
    void qc.prefetchQuery(categoriesQueryOptions());
    void qc.prefetchQuery(tagsQueryOptions());
  },
};

PREFETCHERS['/tasks'] = (qc) => {
  if (window.matchMedia('(min-width: 640px)').matches) void qc.prefetchQuery(tasksListQueryOptions());
  void qc.prefetchQuery(assignableUsersAllQueryOptions());
  void qc.prefetchQuery(departmentsQueryOptions());
  void qc.prefetchQuery(storesQueryOptions());
  void qc.prefetchQuery(tagsQueryOptions());
};

PREFETCHERS['/todo'] = (qc) => {
  void qc.prefetchQuery(todosQueryOptions());
};

PREFETCHERS['/events'] = (qc) => {
  void qc.prefetchQuery(eventsQueryOptions());
};

PREFETCHERS['/calendar'] = (qc) => {
  void qc.prefetchQuery(tasksListQueryOptions());
  void qc.prefetchQuery(ticketsBoardQueryOptions());
  void qc.prefetchQuery(eventsQueryOptions());
};

PREFETCHERS['/admin/directory'] = (qc) => {
  void qc.prefetchQuery(usersQueryOptions());
  void qc.prefetchQuery(departmentsQueryOptions());
  void qc.prefetchQuery(storesQueryOptions());
};

PREFETCHERS['/checklists'] = (qc) => {
  void qc.prefetchQuery(storesQueryOptions());
  void qc.prefetchQuery(departmentsQueryOptions());
};

PREFETCHERS['/checklists/team'] = (qc) => {
  void qc.prefetchQuery(storesQueryOptions());
  void qc.prefetchQuery(departmentsQueryOptions());
};
PREFETCHERS['/admin/tickets'] = PREFETCHERS['/tickets'];

const hasSlowConnection = () => {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !!conn?.saveData;
};

/** Each menu page's code. The admin area's own frame comes with its first page. */
const MENU_PAGES: Record<string, { preload: () => Promise<unknown> }[]> = {
  '/': [pages.HomePage],
  '/tickets': [pages.TicketList],
  '/tickets/approvals': [pages.TeamApprovalsPage],
  '/tickets/turnaround': [pages.TatLegReportPage],
  '/tasks': [pages.TaskList],
  '/tasks/smart': [pages.TaskList],
  '/tasks/draft': [pages.DraftDelegationsPage],
  '/tasks/archived': [pages.ArchivedDelegationsPage],
  '/tasks/team': [pages.AdminTaskList],
  '/todo': [pages.TodoPage],
  '/work': [pages.WorkListPage],
  '/events': [pages.EventList],
  '/calendar': [pages.CalendarPage],
  '/leave': [pages.TimeOffPage],
  '/settings': [pages.SettingsLayout, pages.AccountSettings],
  '/verify': [pages.VerificationQueue],
  '/analytics': [pages.OrgOverview],
  '/team/bi': [pages.BiDashboardPage],
  '/team/fill': [pages.FillHub],
  '/checklists': [pages.MyChecklists],
  '/checklists/team': [pages.TeamChecklists],
  '/checklists/approvals': [pages.ChecklistApprovals],
  '/checklists/audit-history': [pages.AuditHistory],
  '/checklists/history': [pages.ChecklistHistory],
  '/checklists/weekly': [pages.ChecklistWeeklyReport],
  '/admin': [pages.AdminLayout, pages.OrgOverview],
  '/admin/owner': [pages.OwnerPage],
  '/admin/bi': [pages.BiDashboardPage],
  '/admin/scores': [pages.ScoresPage],
  '/admin/directory': [pages.DirectoryPage],
  '/admin/scheduled-checklists': [pages.ChecklistTemplatesGrid],
  '/admin/checklist-templates': [pages.ChecklistTemplateList],
  '/admin/checklist-former': [pages.FormerPeoplePage],
  '/admin/checklist-na': [pages.ChecklistNaPage],
  '/admin/checklist-recycle': [pages.AdminRecycleView],
  '/admin/checklist-test-data': [pages.TestDataCleanupPage],
  '/admin/dress-types': [pages.DressTypesPage],
  '/admin/labels': [pages.LabelsPage],
  '/admin/reports': [pages.ReportsPage],
  '/admin/audit-log': [pages.AuditLogPage],
  '/admin/system-health': [pages.SystemHealthPage],
  '/admin/settings': [pages.SettingsPage],
};

const pathOnly = (to: string) => to.split('?')[0];

const loadersOf = (to: string) => (MENU_PAGES[pathOnly(to)] ?? []).map((page) => page.preload);

/** Brings the code of a menu's pages while nothing else is going on, so each opens at once. No data is fetched. */
export const preloadPages = (paths: readonly string[]) =>
  hasSlowConnection() ? undefined : preloadWhenIdle(...paths.flatMap(loadersOf));

export const usePrefetchRoute = () => {
  const queryClient = useQueryClient();
  const { token } = useAuth();
  return useCallback(
    (path: string) => {
      if (!token || hasSlowConnection()) return;
      for (const load of loadersOf(path)) void load().catch(() => undefined);
      PREFETCHERS[pathOnly(path)]?.(queryClient);
    },
    [queryClient, token],
  );
};

/** Handlers for a link that make its page ready as soon as it looks like it will be opened. */
export const useWarmLink = () => {
  const prefetchRoute = usePrefetchRoute();
  return (to: string) => {
    const warm = () => prefetchRoute(to);
    return { onMouseEnter: warm, onFocus: warm, onTouchStart: warm };
  };
};

/** Readies a side menu's pages. A phone readies its bottom bar instead, so there only the admin area's frame is added. */
export const usePreloadMenu = (paths: readonly string[]) => {
  const key = paths.join(' ');
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 768px)').matches;
    return preloadPages(key.split(' ').filter((path) => wide || path === '/admin'));
  }, [key]);
};
