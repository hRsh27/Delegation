import { CheckCheck, MoreHorizontal, Volume2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Dropdown } from '../../components';
import { PHONE_ICON_BUTTON_CLASS } from '../tasks/phone/phoneClasses';
import { useMarkAllNotificationsReadMutation, useUnreadCountQuery } from './hooks';

/** What to do with the whole list: mark it read, or change how it sounds. */
export const NotificationMenu = ({ onLeave }: { onLeave?: () => void }) => {
  const navigate = useNavigate();
  const { data: unread = 0 } = useUnreadCountQuery();
  const markAllRead = useMarkAllNotificationsReadMutation();
  return (
    <Dropdown
      title="Notifications"
      align="end"
      items={[
        { label: 'Mark all as read', icon: CheckCheck, disabled: unread === 0 || markAllRead.isPending, onClick: () => markAllRead.mutate() },
        { label: 'Sounds and alarms', icon: Volume2, onClick: () => { onLeave?.(); navigate('/settings/alerts'); } },
      ]}
      trigger={(
        <button type="button" aria-label="More for notifications" className={PHONE_ICON_BUTTON_CLASS}>
          <MoreHorizontal size={18} aria-hidden="true" />
        </button>
      )}
    />
  );
};
