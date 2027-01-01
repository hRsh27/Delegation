import { toast } from 'sonner';
import { NotificationPopup } from './NotificationPopup';

export interface ArrivedNotification {
  id: string;
  type: string;
  title: string;
  message?: string;
  path: string | null;
}

interface PopupActions {
  onOpen: (n: ArrivedNotification) => void;
  onSeeAll: () => void;
}

const SHOW_MS = 8000;
const PHONE_ID = 'phone-notifications';
const PHONE_QUERY = '(max-width: 639px)';

/** What waits in the phone's one card. */
let waiting: ArrivedNotification[] = [];
const clearWaiting = () => { waiting = []; };

const showOnPhone = (n: ArrivedNotification, { onOpen, onSeeAll }: PopupActions) => {
  waiting = [n, ...waiting.filter((w) => w.id !== n.id)];
  const many = waiting.length > 1;
  const shown = waiting;
  const act = (run: () => void) => () => {
    toast.dismiss(PHONE_ID);
    run();
  };
  toast.custom(() => (
    <NotificationPopup
      type={n.type}
      title={many ? `${shown.length} new notifications` : n.title}
      message={many ? [...new Set(shown.map((w) => w.title))].join(', ') : n.message}
      open={many ? { label: 'See all', onClick: act(onSeeAll) } : n.path ? { label: 'Open', onClick: act(() => onOpen(n)) } : undefined}
      onLater={() => toast.dismiss(PHONE_ID)}
      withClose={false}
    />
  ), { id: PHONE_ID, duration: SHOW_MS, position: 'top-center', onDismiss: clearWaiting, onAutoClose: clearWaiting });
};

/** One card at the top of a phone that gathers what arrives; a card each in the corner of a wide screen. */
export const showNotificationPopup = (n: ArrivedNotification, actions: PopupActions) => {
  if (window.matchMedia(PHONE_QUERY).matches) return showOnPhone(n, actions);
  toast.custom((id) => (
    <NotificationPopup
      type={n.type}
      title={n.title}
      message={n.message}
      open={n.path ? { label: 'Open', onClick: () => { toast.dismiss(id); actions.onOpen(n); } } : undefined}
      onLater={() => toast.dismiss(id)}
      withClose
    />
  ), { id: n.id, duration: SHOW_MS });
};
