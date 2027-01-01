import { useEffect } from 'react';
import { useLocation, useMatch } from 'react-router';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { useNow } from '../../../lib/useNow';
import { AlarmStack } from './AlarmStack';
import { ChecklistAlarmScreen } from './ChecklistAlarmScreen';
import { announceAlarmScreen, useAlarmRings } from './useAlarmTone';
import { useMyAlarms } from './useAlarms';

/** The alarms of this person over every page: the one that rings now takes the screen, and the rest wait at the top of the page. */
export const ChecklistAlarmBanner = () => {
  const now = useNow(30_000);
  const alarms = useMyAlarms(now);
  // The run being filled already shows its own deadline, so its alarm doesn't sit on top of it.
  const openRunId = useMatch('/checklists/:id')?.params.id;
  // Notifications lists the alarms itself.
  const { pathname } = useLocation();
  const isListed = pathname === '/notifications';
  // A phone has room for the whole card only on Home.
  const compact = useIsPhone() && pathname !== '/';

  const ringing = alarms.ringing.filter((a) => a.instanceId !== openRunId);
  const onScreen = useAlarmRings(ringing, now);
  useEffect(announceAlarmScreen, []);
  if (!ringing.length) return null;

  return (
    <>
      <ChecklistAlarmScreen alarms={onScreen} now={now} />
      {!isListed && <div role="alert"><AlarmStack alarms={ringing} now={now} compact={compact} /></div>}
    </>
  );
};
