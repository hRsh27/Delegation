import { Fragment, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSwipeToClose } from '../../lib/useSwipeToClose';
import { Link, Outlet, useLocation } from 'react-router';
import { MaintenanceNotice } from '../../components/offlineBanner/MaintenanceNotice';
import {
  LayoutDashboard,
  Contact,
  Settings,
  FileDown,
  Tags,
  LogOut,
  Repeat,
  CalendarOff,
  ChevronDown,
  X,
  History,
  HeartPulse,
  Grid3x3,
  Trophy,
  Crown,
  BarChart3,
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { useAuth } from "../../context/AuthContext";
import { BottomNav } from "../../components/layout";
import { AdminMenuContext } from "../../components/layout/adminMenuContext";
import { hasOwnPhoneHeader, isChecklistBuilderPath } from "../../lib/appNav";
import { BrandLogo } from "../../components/brandLogo";
import { RouteFallback } from "../../components/skeleton";
import { Breadcrumbs } from "../../components/breadcrumbs";
import { PageHeaderTitleContext } from "../../components/pageHeader/pageHeaderContext";
import { AdminHeader } from "./AdminHeader";
import { ViewAsBanner } from "../viewAs/ViewAsBanner";
import { getAdminBreadcrumbs } from "./adminBreadcrumbs";
import { NavFlyout } from '../../components/layout/NavFlyout';
import { RailTip } from '../../components/layout/RailTip';
import { SidebarCollapseButton } from '../../components/layout/SidebarCollapseButton';
import { useExpandedGroups } from '../../components/layout/useExpandedGroups';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface AdminNavChild {
  to: string;
  label: string;
  adminOnly?: boolean;
}

type AdminNavGroup = 'insights' | 'manage' | 'system';

const GROUP_LABEL: Record<AdminNavGroup, string> = { insights: 'Insights', manage: 'Manage', system: 'System' };

interface AdminNavItem {
  group: AdminNavGroup;
  to: string;
  icon: typeof LayoutDashboard;
  label: string;
  end: boolean;
  ownerOnly?: boolean;
  children?: AdminNavChild[];
}

const CHECKLIST_CHILDREN: AdminNavChild[] = [
  { to: '/admin/scheduled-checklists', label: 'Recurring Checklists' },
  { to: '/admin/dress-types', label: 'Dress Types' },
  { to: '/admin/checklist-na', label: 'N/A rules' },
  { to: '/admin/checklist-former', label: 'Former People' },
  { to: '/admin/checklist-templates', label: 'Task Templates' },
  { to: '/admin/checklist-recycle', label: 'Recycle bin', adminOnly: true },
  { to: '/admin/checklist-test-data', label: 'Remove old runs', adminOnly: true },
];

const NAV: AdminNavItem[] = [
  { group: 'insights', to: '/admin/owner', icon: Crown, label: 'Owner view', end: false },
  { group: 'insights', to: '/admin', icon: LayoutDashboard, label: 'Overview & Analytics', end: true },
  { group: 'insights', to: '/admin/bi', icon: BarChart3, label: 'BI Dashboard', end: false },
  { group: 'insights', to: '/admin/scores', icon: Trophy, label: 'Scores', end: false },
  { group: 'insights', to: '/team/fill', icon: Grid3x3, label: 'Checklist Fill', end: false },
  { group: 'insights', to: '/leave', icon: CalendarOff, label: 'Leave & holidays', end: false, ownerOnly: true },
  { group: 'manage', to: '/admin/directory', icon: Contact, label: 'People & Teams', end: false },
  { group: 'manage', to: '/admin/scheduled-checklists', icon: Repeat, label: 'Checklists', end: false, children: CHECKLIST_CHILDREN },
  { group: 'system', to: '/admin/labels', icon: Tags, label: 'Labels', end: false },
  { group: 'system', to: '/admin/reports', icon: FileDown, label: 'Reports', end: false },
  { group: 'system', to: '/admin/audit-log', icon: History, label: 'Audit Log', end: false },
  { group: 'system', to: '/admin/system-health', icon: HeartPulse, label: 'System Health', end: false },
  { group: 'system', to: '/admin/settings', icon: Settings, label: 'Settings', end: false },
];

const PC_HIDDEN_PATHS = ['/admin/owner', '/admin/audit-log', '/admin/system-health'];

const PAGE_GUTTER = 'mx-auto w-full max-w-(--container-width) px-3 sm:px-4 lg:px-5 xl:px-6';

// Same look as the main sidebar (components/layout/Sidebar.tsx), in shorter rows because this menu is longer.
const NAV_ROW =
  'group/link relative flex w-full flex-1 min-w-0 min-h-11 lg:min-h-10 items-center rounded-xl px-2.5 py-1 text-sm text-left outline-none cursor-pointer transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40';
const NAV_ROW_ACTIVE = 'font-semibold text-primary-700 dark:text-primary-300';
const NAV_ROW_FILL = 'bg-primary-500/10 dark:bg-primary-500/15';
const NAV_ROW_IDLE = 'font-medium text-text-secondary hover:bg-surface-hover hover:text-text';
const NAV_TILE = 'flex size-8 shrink-0 items-center justify-center rounded-xl transition-[background-color,color,transform] duration-150 group-active/link:scale-95 motion-reduce:group-active/link:scale-100';
const NAV_TILE_ACTIVE = 'bg-primary-800 text-white';
const NAV_TILE_IDLE = 'bg-primary-500/10 text-primary-600 dark:text-primary-300';
const CHILD_LINK =
  'relative flex min-w-0 min-h-11 items-center rounded-lg px-3 py-1.5 t-meta outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 lg:min-h-0';

const SignOutButton = ({ onSignOut, showLabel }: { onSignOut: () => void; showLabel: boolean }) => {
  const button = (
    <button
      type="button"
      onClick={onSignOut}
      aria-label="Sign out"
      className={cn(
        'flex min-h-11 flex-1 cursor-pointer items-center gap-3 rounded-xl px-2.5 text-sm font-medium text-text-secondary outline-none transition-colors duration-200 hover:bg-danger/10 hover:text-danger focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-danger/40 active:scale-[0.985]',
        !showLabel && 'justify-center px-0',
      )}
    >
      <span className="flex size-8 shrink-0 items-center justify-center"><LogOut size={18} aria-hidden="true" /></span>
      {showLabel && 'Sign out'}
    </button>
  );
  return (
    <div className="flex shrink-0 border-t border-border pt-3">
      <RailTip label="Sign out" show={!showLabel}>{button}</RailTip>
    </div>
  );
};

const matchesPath = (pathname: string, to: string) => pathname === to || pathname.startsWith(`${to}/`);

const activeChildTo = (children: AdminNavChild[] | undefined, pathname: string) =>
  children?.filter((child) => matchesPath(pathname, child.to)).sort((a, b) => b.to.length - a.to.length)[0]?.to;

const RAIL_KEY = 'karya-admin-rail';

/** Desktops remember the choice for good, tablets for this visit, phones not at all: their menu always starts closed. */
const railStorage = () => {
  if (window.matchMedia('(min-width: 1024px)').matches) return localStorage;
  if (window.matchMedia('(min-width: 768px)').matches) return sessionStorage;
  return null;
};

const readRailOpen = () => {
  const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
  try {
    const saved = railStorage()?.getItem(RAIL_KEY);
    return isDesktop ? saved !== 'closed' : saved === 'open';
  } catch {
    return isDesktop;
  }
};

export const AdminLayout = () => {
  const { logout, user } = useAuth();
  const location = useLocation();
  const pageRef = useRef<HTMLDivElement>(null);

  const OWNER_NAV_PATHS = ['/admin/owner', '/admin', '/admin/bi', '/admin/scores', '/team/fill', '/leave'];
  const nav = user?.role === 'ADMIN'
    ? NAV.filter((item) => !item.ownerOnly)
    : (user?.role === 'OWNER'
      ? NAV.filter((item) => OWNER_NAV_PATHS.includes(item.to))
      : NAV.filter((item) => !item.ownerOnly && !PC_HIDDEN_PATHS.includes(item.to)))
      .map((item) => (item.children ? { ...item, children: item.children.filter((child) => !child.adminOnly) } : item));

  const [sidebarOpen, setSidebarOpen] = useState(() => readRailOpen());
  useEffect(() => {
    try {
      railStorage()?.setItem(RAIL_KEY, sidebarOpen ? 'open' : 'closed');
    } catch {
      return;
    }
  }, [sidebarOpen]);
  const [isMobileViewport, setIsMobileViewport] = useState(
    () => typeof window !== 'undefined' && !window.matchMedia('(min-width: 768px)').matches
  );
  const mobileDrawerOpen = isMobileViewport && sidebarOpen;
  const mobileDrawerRef = useRef<HTMLElement>(null);
  const closeMobileDrawer = useCallback(() => setSidebarOpen(false), [setSidebarOpen]);
  const openMenu = useCallback(() => setSidebarOpen(true), [setSidebarOpen]);
  const ownPhoneHeader = hasOwnPhoneHeader(location.pathname);
  const fullScreenOnPhone = isChecklistBuilderPath(location.pathname);
  const drawerSwipe = useSwipeToClose(closeMobileDrawer);
  const wasMobileDrawerOpenRef = useRef(false);

  const { expandedKeys, toggleExpanded } = useExpandedGroups(
    NAV.find((item) => activeChildTo(item.children, location.pathname))?.to,
  );

  useEffect(() => {
    const mobileMq = window.matchMedia('(min-width: 768px)');
    const railMq = window.matchMedia('(min-width: 1024px)');
    const handleMobileChange = (e: MediaQueryListEvent) => {
      setIsMobileViewport(!e.matches);
      setSidebarOpen(readRailOpen());
    };
    const handleRailChange = () => setSidebarOpen(readRailOpen());
    mobileMq.addEventListener('change', handleMobileChange);
    railMq.addEventListener('change', handleRailChange);
    return () => {
      mobileMq.removeEventListener('change', handleMobileChange);
      railMq.removeEventListener('change', handleRailChange);
    };
  }, []);

  useEffect(() => {
    if (mobileDrawerOpen) {
      mobileDrawerRef.current?.focus();
      wasMobileDrawerOpenRef.current = true;
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setSidebarOpen(false);
      };
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
    if (wasMobileDrawerOpenRef.current) {
      document.getElementById('admin-sidebar-toggle')?.focus();
    }
    wasMobileDrawerOpenRef.current = false;
  }, [mobileDrawerOpen]);

  const flatNavEntries = NAV.flatMap((item) =>
    item.children?.length
      ? item.children.map((child) => ({ to: child.to, label: child.label, end: false }))
      : [{ to: item.to, label: item.label, end: item.end }]
  );
  const currentNav = flatNavEntries
    .filter((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))
    .sort((a, b) => b.to.length - a.to.length)[0];

  const breadcrumbs = getAdminBreadcrumbs(location.pathname, location.search);

  const handleNavClick = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const navRef = useRef<HTMLElement>(null);
  const drawerNavRef = useRef<HTMLElement>(null);
  useEffect(() => {
    for (const el of [navRef.current, drawerNavRef.current]) {
      const current = Array.from(el?.querySelectorAll<HTMLElement>('[aria-current="page"]') ?? []).find((link) => !link.closest('[inert]'));
      current?.scrollIntoView({ block: 'nearest' });
    }
  }, [location.pathname, sidebarOpen, isMobileViewport]);

  const renderNavItem = ({ to, icon: Icon, label, end, children }: AdminNavItem, isDrawer: boolean) => {
    const hasChildren = !!children?.length;
    const showLabel = isDrawer || sidebarOpen;
    const isExpanded = expandedKeys.has(to);
    const activeChild = activeChildTo(children, location.pathname);
    const isActive = !!activeChild
      || (end ? location.pathname === to : matchesPath(location.pathname, to))
      || (to === '/admin/scores' && location.pathname.startsWith('/admin/data-check'));
    // While the group is open its current sub-page carries the highlight, so only one row is filled.
    const isFilled = isActive && !(showLabel && hasChildren && isExpanded);

    const rowClass = cn(
      NAV_ROW,
      !showLabel && 'justify-center px-0',
      isActive ? NAV_ROW_ACTIVE : NAV_ROW_IDLE,
      isFilled && NAV_ROW_FILL,
    );
    const rowContent = (
      <>
        {!showLabel && isActive && <span aria-hidden="true" className="absolute left-0 top-1/2 h-1/2 w-1 -translate-y-1/2 bg-gold" />}
        <span className={cn(NAV_TILE, isActive ? NAV_TILE_ACTIVE : NAV_TILE_IDLE)}>
          <Icon size={18} aria-hidden="true" />
        </span>
        <span className={cn(showLabel ? 'ml-3 min-w-0 flex-1 truncate' : 'sr-only')}>{label}</span>
      </>
    );

    if (hasChildren && showLabel) {
      return (
        <div key={to}>
          <button type="button" onClick={() => toggleExpanded(to)} aria-expanded={isExpanded} className={rowClass}>
            {rowContent}
            <ChevronDown
              size={16}
              aria-hidden="true"
              className={cn('mr-1.5 shrink-0 text-text-muted transition-transform duration-150 ease-out', isExpanded && 'rotate-180 text-text')}
            />
          </button>
          <div
            inert={!isExpanded}
            aria-hidden={!isExpanded}
            className={cn(
              'grid overflow-hidden transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
              isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
            )}
          >
            <div className="min-h-0">
              <div className="flex flex-col gap-1 pt-1 pb-2 pl-11">
                {children.map((child) => {
                  const isChildActive = child.to === activeChild;
                  return (
                    <Link
                      viewTransition
                      key={child.to}
                      to={child.to}
                      onClick={handleNavClick}
                      aria-current={isChildActive ? 'page' : undefined}
                      className={cn(CHILD_LINK, isChildActive ? cn(NAV_ROW_ACTIVE, NAV_ROW_FILL) : NAV_ROW_IDLE)}
                    >
                      <span className="truncate">{child.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      );
    }

    const link = (
      <Link viewTransition to={to} onClick={handleNavClick} aria-current={isActive ? 'page' : undefined} className={rowClass}>
        {rowContent}
      </Link>
    );

    return (
      <div key={to} className="flex">
        {hasChildren ? (
          <NavFlyout label={label} items={children.map((child) => ({ ...child, active: child.to === activeChild }))}>
            {link}
          </NavFlyout>
        ) : (
          <RailTip label={label} show={!showLabel}>{link}</RailTip>
        )}
      </div>
    );
  };

  const renderNav = (isDrawer: boolean) =>
    nav.map((item, i) => {
      const startsGroup = i === 0 || nav[i - 1].group !== item.group;
      const showLabel = isDrawer || sidebarOpen;
      return (
        <Fragment key={item.to}>
          {startsGroup && i > 0 && <span className="mx-1 my-1.5 h-px shrink-0 bg-border" aria-hidden="true" />}
          {startsGroup && showLabel && (
            <p className="shrink-0 px-3 pb-1 t-meta font-bold tracking-wider text-text-light">{GROUP_LABEL[item.group]}</p>
          )}
          {renderNavItem(item, isDrawer)}
        </Fragment>
      );
    });

  return (
    <div className="flex flex-col h-svh overflow-hidden bg-background text-text transition-colors duration-300 font-sans pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      <a
        href="#main-content"
        inert={mobileDrawerOpen}
        onClick={(e) => { e.preventDefault(); document.getElementById('main-content')?.focus(); }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-xl focus:border focus:border-border focus:bg-surface focus:px-4 t-card font-display font-semibold text-text outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
      >
        Skip to content
      </a>
      <ViewAsBanner />
      <div inert={mobileDrawerOpen} className={cn(ownPhoneHeader && 'max-sm:hidden')}>
        <AdminHeader onToggleSidebar={() => setSidebarOpen(v => !v)} pageLabel={currentNav?.label ?? 'Overview'} />
      </div>

      <div className="flex flex-1 min-h-0 relative">
        <div
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
          className={cn(
            'md:hidden fixed inset-0 z-[45] bg-black/50 motion-safe:backdrop-blur-[2px] touch-manipulation transition-opacity duration-200 ease-out motion-reduce:transition-none',
            sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none',
          )}
        />

        <aside
          ref={mobileDrawerRef}
          {...drawerSwipe.handlers}
          style={drawerSwipe.dragStyle}
          tabIndex={-1}
          role="dialog"
          aria-modal={sidebarOpen}
          inert={!sidebarOpen}
          aria-label="Navigation menu"
          className={cn(
            "md:hidden fixed top-0 bottom-0 left-0 z-50 w-[280px] max-w-[85vw] h-full flex flex-col rounded-r-3xl bg-surface border-r border-border px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))] transition-[translate] duration-200 ease-out will-change-transform motion-reduce:transition-none focus:outline-none",
            sidebarOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"
          )}
        >
          <div className="mb-3 flex shrink-0 items-center justify-between gap-2 border-b border-border pb-3">
            <Link
              to="/"
              viewTransition
              title="KaryaOS home"
              className="flex min-h-11 min-w-0 items-center rounded-lg px-2 outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50"
            >
              <BrandLogo className="size-9" textClassName="text-xl" />
            </Link>
            <button
              type="button"
              onClick={closeMobileDrawer}
              aria-label="Close menu"
              className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted outline-none transition-colors duration-150 hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 active:scale-90"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <nav ref={drawerNavRef} aria-label="Admin" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain scroll-pb-6 no-scrollbar pb-6 [mask-image:linear-gradient(to_bottom,black_calc(100%-1.5rem),transparent)]">
            {renderNav(true)}
          </nav>

          {user && <SignOutButton onSignOut={logout} showLabel />}
        </aside>

        <div className="relative z-20 hidden shrink-0 p-3 md:block">
          <aside
            className={cn(
              'flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface py-5 transition-[width,padding] duration-300 ease-out motion-reduce:transition-none',
              sidebarOpen ? 'w-(--sidebar-width-expanded) px-4' : 'w-(--sidebar-width-collapsed) px-3',
            )}
          >
            <nav ref={navRef} aria-label="Admin" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain no-scrollbar pb-6 [mask-image:linear-gradient(to_bottom,black_calc(100%-1.5rem),transparent)] scroll-pb-6">
              {renderNav(false)}
            </nav>

            {user && <SignOutButton onSignOut={logout} showLabel={sidebarOpen} />}
          </aside>
          <SidebarCollapseButton isOpen={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />
        </div>

        <div inert={mobileDrawerOpen} className="flex min-w-0 flex-1 flex-col bg-background">
          {breadcrumbs && (
            <div className={cn(PAGE_GUTTER, 'shrink-0 pt-3.5 pb-2 max-sm:hidden')}>
              <Breadcrumbs items={breadcrumbs} />
            </div>
          )}
          <main id="main-content" tabIndex={-1} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto outline-none">
            <div className={cn(PAGE_GUTTER, 'pb-44 md:pb-6', breadcrumbs ? 'pt-3.5 sm:pt-2' : 'pt-3.5', ownPhoneHeader && 'max-sm:pt-1.5', fullScreenOnPhone && 'max-sm:p-0')}>
              <div
                ref={pageRef}
                key={location.pathname}
                className="w-full animate-in fade-in slide-in-from-bottom-2 duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                <MaintenanceNotice settingsPath="/admin/settings" />
                <Suspense fallback={<RouteFallback />}>
                  <PageHeaderTitleContext.Provider value={false}>
                    <AdminMenuContext.Provider value={openMenu}>
                      <Outlet />
                    </AdminMenuContext.Provider>
                  </PageHeaderTitleContext.Provider>
                </Suspense>
              </div>
            </div>
          </main>
        </div>

      </div>

      <div inert={mobileDrawerOpen} className={cn(fullScreenOnPhone && 'max-sm:hidden')}>
        <BottomNav />
      </div>
    </div>
  );
};
