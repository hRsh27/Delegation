import { memo, useEffect, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { NavLink, useLocation } from 'react-router';
import { useGoBack } from '../../lib/historyBack';
import {
  ArrowLeft,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { NotificationBell } from '../../features/notifications/NotificationBell';
import { PreviewButton } from '../../features/viewAs/PreviewButton';
import { Dropdown, type DropdownAction } from '../dropdown';
import { BrandLogo } from '../brandLogo';
import { usePublicSettingsQuery } from '../../lib/maintenance';
import { resolveLogoUrl } from '../../lib/uploadsBase';
import { useIsMobile } from '../../lib/useMediaQuery';
import { getPageLabel, getPhonePageLabel } from '../../lib/pageLabels';
import { cn } from '@/lib/utils';
import { haptic } from '../../lib/haptics';
import { useHeaderBack } from './headerBack';
import { hasBackArrow, parentPath } from '../../lib/appNav';
import { greeting as timeGreeting, headerDate } from '../../features/dashboard/dashboardDisplay';
import { HeaderHeading } from './HeaderHeading';
import { getInitials } from '../../lib/getInitials';

const ICON_BUTTON_CLASS =
  'inline-flex items-center justify-center size-10 pointer-coarse:size-11 rounded-xl text-text-muted ' +
  'transition-all duration-200 ease-out cursor-pointer ' +
  'hover:text-text hover:bg-surface-hover hover:border-border-hover border border-transparent ' +
  'active:scale-[0.985] ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50';

const titleCase = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();

const CLOCK_REFRESH_MS = 30_000;

const HeaderImpl = ({ onToggleSidebar }: { onToggleSidebar?: () => void }) => {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const location = useLocation();
  const pageLabel = user ? getPageLabel(location.pathname) : undefined;

  const { data: publicSettings } = usePublicSettingsQuery();
  const orgName = publicSettings?.orgName ?? 'Karya';
  const customLogoSrc = resolveLogoUrl(publicSettings?.logoUrl);

  const initials = getInitials(user?.name ?? 'U');

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), CLOCK_REFRESH_MS);
    return () => clearInterval(id);
  }, []);
  const currentDate = headerDate(now);
  const firstName = (user?.name ?? '').split(' ')[0];
  const isHome = location.pathname === '/';
  const showBack = hasBackArrow(location.pathname);
  const pageBack = useHeaderBack();
  const goBack = useGoBack(parentPath(location.pathname), { replace: true });
  const phoneTitle = isHome ? timeGreeting(now) : user ? getPhonePageLabel(location.pathname) : undefined;
  const phoneDate = isHome && firstName ? `${firstName}, ${currentDate}` : currentDate;

  const isMobile = useIsMobile();
  const accountActions: DropdownAction[] = [
    { label: 'Home', to: '/', icon: LayoutDashboard },
    ...(isMobile ? [{ label: theme === 'light' ? 'Dark mode' : 'Light mode', onClick: toggleTheme, icon: theme === 'light' ? Moon : Sun }] : []),
    { label: 'Settings', to: '/settings', icon: Settings },
    {
      label: 'Sign out',
      onClick: logout,
      icon: LogOut,
      variant: 'destructive',
      separatorBefore: true,
    },
  ];

  return (
    <header
      className="relative z-30 shrink-0 border-b border-border bg-surface"
    >
      <div className="flex items-center gap-2 sm:gap-4 min-h-14 sm:min-h-16 px-3 sm:px-5">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          {showBack && !pageBack && (
            <button
              type="button"
              onClick={() => { haptic('tap'); goBack(); }}
              className={cn(ICON_BUTTON_CLASS, 'md:hidden -ml-1')}
              aria-label="Back"
            >
              <ArrowLeft size={18} strokeWidth={2} />
            </button>
          )}
          {pageBack && (
            <button
              type="button"
              onClick={() => { haptic('tap'); pageBack.onBack(); }}
              className={cn(ICON_BUTTON_CLASS, 'md:hidden -ml-1')}
              aria-label={pageBack.label}
            >
              <ArrowLeft size={18} strokeWidth={2} />
            </button>
          )}
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className={cn(ICON_BUTTON_CLASS, 'md:hidden -ml-1', (showBack || pageBack) && 'max-md:hidden')}
              aria-label="Open menu"
              data-app-menu-button=""
            >
              <Menu size={18} strokeWidth={2} />
            </button>
          )}

          <NavLink
            viewTransition
            to="/"
            title="Home"
            className={`group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50 rounded-xl shrink-0 ${phoneTitle ? 'max-sm:hidden' : ''}`}
          >
            {customLogoSrc ? (
              <span className="flex items-center justify-center size-9 sm:size-10 rounded-xl bg-primary-500/10 border border-primary-500/20">
                <img src={customLogoSrc} alt={orgName} className="h-6 w-auto object-contain" />
              </span>
            ) : (
              <span className="inline-flex rounded-xl">
                <BrandLogo className="size-8 sm:size-9" textClassName="hidden sm:inline-flex text-xl" />
              </span>
            )}
          </NavLink>

          {user && <span className="hidden sm:block h-7 w-px shrink-0 bg-border/70" aria-hidden="true" />}

          {phoneTitle && (
            <div className="sm:hidden flex flex-col min-w-0 leading-tight">
              <span className="t-card font-display font-bold text-text tracking-tight truncate">{pageBack?.title ?? phoneTitle}</span>
              {!pageBack?.title && <span className="t-meta font-medium text-text-muted truncate">{phoneDate}</span>}
            </div>
          )}

          {user && <HeaderHeading title={pageLabel ?? `${timeGreeting(now)}${firstName ? `, ${firstName}` : ''}`} date={currentDate} />}
        </div>

        <div className="flex items-center gap-1 sm:gap-3 ml-auto shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <PreviewButton className={cn(ICON_BUTTON_CLASS, 'text-text-secondary')} />
            {pageBack?.onSearch && (
              <button type="button" onClick={pageBack.onSearch} className={cn(ICON_BUTTON_CLASS, 'sm:hidden')} aria-label="Search">
                <Search size={18} aria-hidden="true" />
              </button>
            )}
            {user && <div className={cn('contents', pageBack?.onSearch && 'max-sm:hidden')}><NotificationBell badgeRing={false} /></div>}
            <button
              onClick={toggleTheme}
              className={cn(ICON_BUTTON_CLASS, 'hidden sm:inline-flex overflow-hidden', 'text-text-secondary')}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              aria-label="Toggle visual theme"
            >
              <span className={`inline-flex transition-transform duration-200 ease-out ${theme === 'light' ? 'rotate-0' : 'rotate-180'}`}>
                {theme === 'light' ? <Moon size={16} strokeWidth={2} /> : <Sun size={16} strokeWidth={2} />}
              </span>
            </button>
          </div>

          {user && <span className="hidden sm:block h-7 w-px shrink-0 bg-border/70" aria-hidden="true" />}

          {user && (
            <Dropdown
              title="Account"
              items={accountActions}
              trigger={
                <button
                  title={user.name}
                  aria-label={`Account menu, ${user.name}${user.role ? `, ${titleCase(user.role)}` : ''}`}
                  className="flex items-center gap-2 h-11 px-1.5 sm:pl-1 sm:pr-2.5 rounded-full text-text-secondary cursor-pointer transition-[color,background-color,border-color,scale] duration-200 hover:bg-surface-hover hover:text-text active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 group"
                >
                  <span className="relative flex items-center justify-center size-8 rounded-full bg-primary-800 dark:bg-primary-600 text-white font-display font-bold t-meta shrink-0">
                    {initials || <User size={14} strokeWidth={2.5} />}
                  </span>
                  <span className="hidden lg:flex flex-col items-start min-w-0 leading-tight py-0.5">
                    <span className="max-w-[120px] truncate t-meta font-display font-bold text-text">{user.name}</span>
                    {user.role && (
                      <span className="max-w-[120px] truncate t-meta font-medium text-text-muted">{titleCase(user.role)}</span>
                    )}
                  </span>
                  <ChevronDown size={16} className="hidden sm:inline text-text-light shrink-0 ml-1 group-hover:text-text-muted transition-colors" strokeWidth={2.5} />
                </button>
              }
            />
          )}
        </div>
      </div>
    </header>
  );
};

export const Header = memo(HeaderImpl);
