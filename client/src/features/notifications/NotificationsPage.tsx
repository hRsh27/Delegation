import { CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button } from '../../components';
import { ROW_GROUP_CLASS } from '../../components/form';
import { deviceWord } from '../../lib/deviceWord';
import { useIsPhone } from '../../lib/useMediaQuery';
import { useNow } from '../../lib/useNow';
import type { ChecklistAlarm } from '../../api/checklistInstances';
import { AlarmRow } from '../checklist/instance/AlarmRow';
import { useMyAlarms, useSnoozeAlarm } from '../checklist/instance/useAlarms';
import { SplitView, WorkPage } from '../workPage/WorkPage';
import { DeviceAlertSwitches } from './DeviceAlertSwitches';
import { useMarkAllNotificationsReadMutation, useUnreadCountQuery } from './hooks';
import { NotificationFeed } from './NotificationFeed';
import { NotificationMenu } from './NotificationMenu';

const AlarmGroup = ({ title, alarms, now, onUndo, busy }: { title: string; alarms: readonly ChecklistAlarm[]; now: number; /** Takes the snooze back. */ onUndo?: (instanceId: string) => void; busy?: boolean }) => {
  const navigate = useNavigate();
  if (!alarms.length) return null;
  return (
    <section aria-label={title} className="flex flex-col gap-1.5">
      <h2 className="px-1 t-meta font-display font-semibold text-text-secondary">{title} <span className="font-medium tabular-nums text-text-light">{alarms.length}</span></h2>
      <ul className={ROW_GROUP_CLASS}>
        {alarms.map((alarm) => (
          <AlarmRow
            key={alarm.instanceId}
            alarm={alarm}
            now={now}
            onOpen={() => navigate(`/checklists/${alarm.instanceId}`)}
            action={onUndo && <Button size="sm" variant="outline" disabled={busy} onClick={() => onUndo(alarm.instanceId)} aria-label={`Ring again now: ${alarm.title}`} className="shrink-0 pointer-coarse:h-11">Undo</Button>}
          />
        ))}
      </ul>
    </section>
  );
};

const MarkAllRead = () => {
  const { data: unread = 0 } = useUnreadCountQuery();
  const markAllRead = useMarkAllNotificationsReadMutation();
  if (!unread) return null;
  return (
    <Button variant="outline" size="sm" onClick={() => markAllRead.mutate()} isLoading={markAllRead.isPending} className="bg-surface pointer-coarse:h-11">
      <CheckCheck aria-hidden="true" />
      Mark all as read
    </Button>
  );
};

export const NotificationsPage = () => {
  const now = useNow(30_000);
  const isPhone = useIsPhone();
  const { ringing, snoozed } = useMyAlarms(now);
  const { cancel, isPending } = useSnoozeAlarm();

  return (
    <WorkPage title="Notifications" bare>
      <SplitView
        sideWidth="narrow"
        side={(
          <>
            <div className="contents max-xl:hidden"><AlarmGroup title="Ringing now" alarms={ringing} now={now} /></div>
            <AlarmGroup title="Snoozed" alarms={snoozed} now={now} onUndo={cancel} busy={isPending} />
            <div className="contents max-sm:hidden"><DeviceAlertSwitches title={`On this ${deviceWord()}`} /></div>
          </>
        )}
      >
        <NotificationFeed alarmsBeside action={isPhone ? <NotificationMenu /> : <MarkAllRead />} />
      </SplitView>
    </WorkPage>
  );
};
