import { useMemo } from 'react';
import { useMyFocusChecklistsQuery } from '../checklist/hook';
import { instanceDueInDays, instanceOpensOnLaterDay } from '../checklist/checklistDisplay';
import { DASHBOARD_QUERY_OPTIONS } from '../../lib/dashboardQuery';
import { useSharedNow } from '../../lib/useSharedNow';

/**
 * A line such as "1 opens Tue, 8 Dec" for the user's own checklists that are given but not open yet
 * (an exhibition run shows a week early). Today's counts leave them out, so without it the Home card
 * reads 0 next to a NEW chip for the same run.
 */
export const useUpcomingChecklistHint = (enabled: boolean): string | undefined => {
  const { data } = useMyFocusChecklistsQuery(DASHBOARD_QUERY_OPTIONS);
  const now = useSharedNow();
  return useMemo(() => {
    if (!enabled || !data) return undefined;
    const upcoming = data
      .filter((run) => instanceDueInDays(run, now) === null && !!instanceOpensOnLaterDay(run, now))
      .sort((a, b) => a.periodStart.localeCompare(b.periodStart));
    const first = upcoming[0];
    if (!first) return undefined;
    const day = instanceOpensOnLaterDay(first, now);
    return upcoming.length === 1 ? `1 opens ${day}` : `${upcoming.length} open from ${day}`;
  }, [enabled, data, now]);
};
