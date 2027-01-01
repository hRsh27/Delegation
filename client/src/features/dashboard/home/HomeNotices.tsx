import { CalendarPlus, UserCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../../context/AuthContext';
import { dayFromKey, dayText, monthText } from '../../../lib/dayText';
import { useMyExtraWorkingDaysQuery } from '../../admin/holidays/hook';
import { useApprovalCoverQuery } from '../../checklist/useApprovalCover';
import { PhoneListRow } from '../../tasks/phone/PhoneListRow';
import { RoundIcon } from '../../workPage/RecordDetail';
import { CARD_CLASS } from '@/components/card';

/** "Sunday 10 Jan" */
const dayLabel = (day: Date) => `${day.toLocaleDateString(undefined, { weekday: 'long' })} ${day.getDate()} ${monthText(day)}`;

const NOTICE_CLASS = `${CARD_CLASS} overflow-clip`;

/** The next extra working day this person works. */
export const WorkingDayNotice = ({ today }: { today: string }) => {
  const navigate = useNavigate();
  const { data } = useMyExtraWorkingDaysQuery();
  const next = data?.find((d) => d.date >= today);
  if (!next) return null;
  const day = dayFromKey(next.date);
  return (
    <ul aria-label="Extra working day" className={NOTICE_CLASS}>
      <PhoneListRow
        id={next.id}
        title={next.date === today ? 'Today is an extra working day' : `${dayLabel(day)} is a working day`}
        avatar={<RoundIcon icon={CalendarPlus} tone="bg-solid-ticket" />}
        onOpen={() => void navigate(`/calendar?day=${next.date}`, { viewTransition: true })}
      >
        {next.reason.trim()} · your checklists run
      </PhoneListRow>
    </ul>
  );
};

const COVER_ROLES = new Set(['ADMIN', 'PC', 'MANAGER', 'SENIOR']);

const CoverRow = ({ to }: { to: string }) => {
  const navigate = useNavigate();
  const { data } = useApprovalCoverQuery();
  const active = data?.received.filter((row) => row.active) ?? [];
  if (!active.length) return null;
  const until = new Date(Math.max(...active.map((row) => Date.parse(row.endsAt))));
  return (
    <ul aria-label="Approval cover" className={NOTICE_CLASS}>
      <PhoneListRow
        id="cover"
        title={`You are covering approvals for ${active.map((row) => row.fromName).join(', ')}`}
        avatar={<RoundIcon icon={UserCheck} tone="bg-primary-600" />}
        onOpen={() => void navigate(to, { viewTransition: true })}
      >
        Until {dayText(until)}. Their work shows in your approvals.
      </PhoneListRow>
    </ul>
  );
};

/** Whose approvals this person is doing for now. */
export const CoverNotice = () => {
  const { user } = useAuth();
  if (!user || !COVER_ROLES.has(user.role)) return null;
  return <CoverRow to={user.role === 'ADMIN' || user.role === 'PC' ? '/verify' : '/tickets/approvals?tab=checklists'} />;
};
