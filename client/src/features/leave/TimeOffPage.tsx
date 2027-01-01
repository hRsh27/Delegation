import { startTransition } from 'react';
import { useSearchParams } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { HolidaysPage } from '../admin/holidays';
import type { PageTabsProps } from '../workPage/UnderlineTabs';
import { LeavePage } from './LeavePage';

type Tab = 'leave' | 'holidays';

const TABS: PageTabsProps<Tab>['tabs'] = [
  { value: 'leave', label: 'Leave' },
  { value: 'holidays', label: 'Holidays' },
];

/** Leave and holidays on one page: everyone sees both, Admin and PC also manage the holiday list. */
export const TimeOffPage = () => {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'holidays' ? 'holidays' : 'leave';
  const scope: PageTabsProps<Tab> = {
    value: tab,
    tabs: TABS,
    onChange: (next) => startTransition(() => setParams(next === 'leave' ? {} : { tab: next }, { replace: true })),
  };

  return tab === 'leave'
    ? <LeavePage scope={scope} />
    : <HolidaysPage scope={scope} canManage={user?.role === 'ADMIN' || user?.role === 'PC'} />;
};
