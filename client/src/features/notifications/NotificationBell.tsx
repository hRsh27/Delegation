import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Bell, BellRing } from 'lucide-react';
import { useNavigate } from 'react-router';
import { cn } from '@/lib/utils';
import { RollingCount } from '../../components/rollingCount';
import { Popover, PopoverContent, PopoverTrigger } from '../../components/ui/popover';
import { haptic } from '../../lib/haptics';
import { setAppBadge } from '../../lib/push';
import { useIsPhone } from '../../lib/useMediaQuery';
import { PHONE_PAGE_TINT } from '../tasks/phone/phoneTaskDisplay';
import { PhonePage } from '../tasks/phone/PhonePage';
import { useUnreadCountQuery } from './hooks';
import { NotificationFeed } from './NotificationFeed';
import { NotificationMenu } from './NotificationMenu';
import { useNotificationSocket } from './useNotificationSocket';

interface NotificationBellProps {
  tone?: 'light' | 'dark';
  badgeRing?: boolean;
  accent?: boolean;
}

export const NotificationBell = ({ tone = 'light', badgeRing = true, accent = false }: NotificationBellProps) => {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const isPhone = useIsPhone();
  const [justArrived, setJustArrived] = useState(false);
  const arrivalTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navigate = useNavigate();

  useNotificationSocket({
    onArrive: () => {
      if (arrivalTimer.current) clearTimeout(arrivalTimer.current);
      setJustArrived(true);
      arrivalTimer.current = setTimeout(() => setJustArrived(false), 1600);
    },
    navigate,
  });
  useEffect(() => () => { if (arrivalTimer.current) clearTimeout(arrivalTimer.current); }, []);

  const { data: unreadCount = 0 } = useUnreadCountQuery();
  useEffect(() => { setAppBadge(unreadCount); }, [unreadCount]);

  const close = () => setOpen(false);

  const bell = (props: ComponentProps<'button'> = {}) => (
    <button
      type="button"
      {...props}
      className={cn(
        "relative flex items-center justify-center size-10 pointer-coarse:size-11 rounded-full border transition-[color,background-color,border-color,scale] duration-200 cursor-pointer touch-manipulation active:scale-[0.985]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500",
        tone === 'dark'
          ? cn("border-transparent text-white/70 hover:text-white hover:bg-white/10", open && "bg-white/10 text-white")
          : accent
            ? cn("text-primary-600 dark:text-primary-300 hover:bg-primary-500/10", open && "bg-primary-500/10")
            : cn(
                "border-transparent text-text-secondary hover:bg-surface-hover hover:text-text",
                open && "bg-surface-hover text-text"
              ),
        justArrived && !open && (tone === 'dark' ? 'text-white bg-white/10' : 'text-text bg-surface-hover')
      )}
      aria-label={`Notifications ${unreadCount > 0 ? `(${unreadCount} unread)` : ''}`}
      title={unreadCount > 0 ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}` : 'Notifications'}
      aria-haspopup="dialog"
      aria-expanded={open}
    >
      {unreadCount > 0 ? (
        <BellRing className={cn("size-5 transition-transform duration-300", open && "scale-90", justArrived && "animate-[bell-ring_0.5s_ease-in-out]")} strokeWidth={2.25} />
      ) : (
        <Bell className={cn("size-5 transition-transform duration-300", open && "scale-90")} strokeWidth={2} />
      )}

      {unreadCount > 0 && (
        <span className={cn(
          "absolute -top-1.5 -right-1.5 flex items-center justify-center min-w-5 h-5 px-1.5",
          "rounded-full bg-danger text-white t-meta font-display font-extrabold leading-none tabular-nums",
          badgeRing ? "ring-2 ring-surface" : "ring-2 ring-surface/80",
          "animate-in zoom-in duration-300",
          justArrived && "animate-pulse"
        )}>
          <RollingCount value={unreadCount} max={9} />
        </span>
      )}
    </button>
  );

  if (isPhone) {
    return (
      <>
        {bell({ onClick: () => { haptic('tap'); setOpen(true); } })}
        {open && (
          <PhonePage title="Notifications" description="Updates about your delegations, tickets and checklists" leave="back" onLeave={close} action={<NotificationMenu onLeave={close} />}>
            <NotificationFeed onLeave={close} />
          </PhonePage>
        )}
      </>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{bell()}</PopoverTrigger>
      <PopoverContent
        ref={panelRef}
        align="end"
        aria-label="Notifications"
        onOpenAutoFocus={(e) => { e.preventDefault(); panelRef.current?.focus({ preventScroll: true }); }}
        className={cn('flex h-[min(44rem,var(--radix-popover-content-available-height))] w-[26.5rem] flex-col overflow-clip p-0', PHONE_PAGE_TINT)}
      >
        <div className="flex shrink-0 items-center justify-between py-1.5 pr-1.5 pl-4">
          <h2 className="t-section font-display font-semibold text-text">Notifications</h2>
          <NotificationMenu onLeave={close} />
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3 pb-3 *:shrink-0 custom-scrollbar">
          <NotificationFeed short onLeave={close} />
        </div>
        <button
          type="button"
          onClick={() => { close(); navigate('/notifications'); }}
          className="flex min-h-12 shrink-0 cursor-pointer items-center justify-center bg-surface text-sm font-display font-semibold text-primary-700 outline-none transition-colors duration-150 ease-out hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 dark:text-primary-300"
        >
          See all notifications
        </button>
      </PopoverContent>
    </Popover>
  );
};
