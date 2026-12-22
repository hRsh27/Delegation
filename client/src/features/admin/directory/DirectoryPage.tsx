import { lazy, Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Contact, Users, Building2, Store, Network, Radio, Tag, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { PageHeader, Skeleton } from '../../../components';
import { useAuth } from '../../../context/AuthContext';
import { UserList } from '../users';
import { AccessRequestsPanel } from '../accessRequests/AccessRequestsPanel';
import { useDepartmentsQuery, useUsersQuery } from '../hook';
import { useStoresQuery } from '../../tickets/hook';
import { DirectoryStats } from './DirectoryStats';
import { countOrg } from './orgCounts';
import { DirectoryPhoneHeader } from './phone/DirectoryPhoneHeader';
import { PlacingNotice } from './phone/PlacingNotice';
import { AddSlotContext } from './phone/addSlot';
import { DepartmentList } from '../department';
import { StoreList } from '../store';

const PresenceOverview = lazy(() => import('../presence').then((m) => ({ default: m.PresenceOverview })));
const RolesPage = lazy(() => import('../customRoles/RolesPage').then((m) => ({ default: m.RolesPage })));
const OrgStructurePage = lazy(() => import('../orgStructure').then((m) => ({ default: m.OrgStructurePage })));
const CategoryList = lazy(() => import('../../settings/CategoryList').then((m) => ({ default: m.CategoryList })));
const PeopleSettings = lazy(() => import('./PeopleSettings').then((m) => ({ default: m.PeopleSettings })));

const TABS = [
  { value: 'users', label: 'Users', icon: Users },
  { value: 'departments', label: 'Departments', icon: Building2 },
  { value: 'stores', label: 'Stores', icon: Store },
  { value: 'structure', label: 'Org structure', icon: Network },
  { value: 'online', label: "Who's online", icon: Radio },
  { value: 'categories', label: 'Ticket categories', icon: Tag },
  { value: 'roles', label: 'Roles', icon: ShieldCheck },
  { value: 'settings', label: 'Settings', icon: SlidersHorizontal },
] as const;

type TabValue = (typeof TABS)[number]['value'];

/** Phones show these three as tabs; the rest sit in the header's menu. */
const PHONE_TABS: readonly TabValue[] = ['users', 'departments', 'stores'];

const TAB_CLASS = cn(
  'flex-row gap-1.5 min-h-11 flex-[0_0_auto] px-4 rounded-none border-b-2 border-transparent -mb-px text-sm font-display font-semibold',
  'data-[state=active]:border-primary-600 dark:data-[state=active]:border-primary-400 hover:border-border-hover data-[state=active]:hover:border-primary-600',
);

/** Each tab's content fades and rises in as it opens; skipped under reduced motion. */
const TAB_PANEL = 'animate-in fade-in-0 slide-in-from-bottom-1 duration-200 ease-out';

const TAB_ROLES: Partial<Record<TabValue, readonly string[]>> = {
  categories: ['ADMIN', 'PC'],
  roles: ['ADMIN'],
  settings: ['ADMIN'],
};

export const DirectoryPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const visibleTabs = TABS.filter((t) => !TAB_ROLES[t.value] || (!!user && TAB_ROLES[t.value]!.includes(user.role)));
  const tabParam = searchParams.get('tab');
  const tab: TabValue = visibleTabs.find((t) => t.value === tabParam)?.value ?? 'users';
  const setTab = (next: TabValue) => setSearchParams(new URLSearchParams({ tab: next }), { replace: true });
  const moreTabs = visibleTabs.filter((t) => !PHONE_TABS.includes(t.value));
  const moreActive = moreTabs.find((t) => t.value === tab);
  const [addSlot, setAddSlot] = useState<HTMLElement | null>(null);

  const { data: users } = useUsersQuery();
  const { data: departments } = useDepartmentsQuery();
  const { data: stores } = useStoresQuery();
  const counts = useMemo(() => countOrg(users, departments, stores), [users, departments, stores]);
  const phoneTabs = [
    { value: 'users' as const, label: 'People', icon: Users, count: users?.length },
    { value: 'departments' as const, label: 'Departments', icon: Building2, count: departments?.length },
    { value: 'stores' as const, label: 'Stores', icon: Store, count: stores?.length },
  ];

  return (
    <AddSlotContext.Provider value={addSlot}>
      <div className="flex flex-col gap-3 w-full sm:gap-5">
        <DirectoryPhoneHeader
          title={moreActive?.label ?? 'People & Teams'}
          tabs={phoneTabs}
          more={moreTabs}
          active={tab}
          onSelect={setTab}
          onAddSlot={setAddSlot}
        />
        <div className="hidden flex-col gap-5 sm:flex">
          <PageHeader icon={Contact} title="People & Teams" />
          <DirectoryStats />
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(v as TabValue)} className="gap-4">
          <TabsList className="hidden h-auto w-full flex-wrap gap-0 overflow-visible rounded-none border-b border-border bg-transparent p-0 ring-0 [&>span[aria-hidden=true]]:hidden sm:flex">
            {visibleTabs.map(({ value, label, icon: Icon }) => (
              <TabsTrigger key={value} value={value} className={TAB_CLASS}>
                <Icon className="size-4 sm:size-3.5" aria-hidden />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="users" className={cn(TAB_PANEL, 'flex flex-col gap-4 max-md:pb-20')}>
            <AccessRequestsPanel />
            <PlacingNotice counts={counts} />
            <UserList />
          </TabsContent>
          <TabsContent value="departments" className={cn(TAB_PANEL, 'max-md:pb-20')}>
            <DepartmentList />
          </TabsContent>
          <TabsContent value="stores" className={cn(TAB_PANEL, 'max-md:pb-20')}>
            <StoreList />
          </TabsContent>
          <TabsContent value="online" className={TAB_PANEL}>
            <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
              <PresenceOverview />
            </Suspense>
          </TabsContent>
          <TabsContent value="categories" className={TAB_PANEL}>
            <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
              <CategoryList />
            </Suspense>
          </TabsContent>
          <TabsContent value="roles" className={TAB_PANEL}>
            <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
              <RolesPage />
            </Suspense>
          </TabsContent>
          <TabsContent value="settings" className={TAB_PANEL}>
            <Suspense fallback={<Skeleton className="h-48 max-w-xl rounded-2xl" />}>
              <PeopleSettings />
            </Suspense>
          </TabsContent>
          <TabsContent value="structure" className={TAB_PANEL}>
            <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
              <OrgStructurePage embedded />
            </Suspense>
          </TabsContent>
        </Tabs>
      </div>
    </AddSlotContext.Provider>
  );
};
