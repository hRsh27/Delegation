import { startTransition, useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { CalendarHeart, CalendarOff } from 'lucide-react';
import { SlidingTabs, type SlidingTabOption, TabSlide } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { HolidaysPage } from '../admin/holidays';
import { LeavePage } from './LeavePage';

type Tab = 'leave' | 'holidays';

const TABS: readonly SlidingTabOption<Tab>[] = [
  { value: 'leave', label: 'Leave', icon: CalendarOff },
  { value: 'holidays', label: 'Holidays', icon: CalendarHeart },
];

/** Leave and holidays on one page: everyone sees both, Admin and PC also manage the holiday list. */
export const TimeOffPage = () => {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'holidays' ? 'holidays' : 'leave';
  const canManageHolidays = user?.role === 'ADMIN' || user?.role === 'PC';

  const setTab = useCallback((next: Tab) => {
    startTransition(() => setParams(next === 'leave' ? {} : { tab: next }, { replace: true }));
  }, [setParams]);

  return (
    <div className="mx-auto flex w-full max-w-(--container-width) flex-col gap-3 pt-2.5 sm:gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="max-sm:sr-only t-section font-display font-bold text-text">Leave and holidays</h1>
        <SlidingTabs label="Leave or holidays" value={tab} options={TABS} onChange={setTab} fill="phone" />
      </div>
      <TabSlide at={TABS.findIndex((t) => t.value === tab)}>
        {tab === 'leave' ? <LeavePage /> : <HolidaysPage canManage={canManageHolidays} />}
      </TabSlide>
    </div>
  );
};
