import { ClipboardCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../../context/AuthContext';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PhoneListRow, PhoneListSection } from '../../tasks/phone/PhoneListRow';
import { RUN_STATUS } from '../review/runStatus';
import { useLatelyDecidedQuery } from '../useChecklistDecisions';
import { doneDay } from './WorkRow';

/** The last few checklists that were approved or sent back. */
export const Lately = ({ today, now, onSeeAll }: { today: string; now: number; onSeeAll: () => void }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data } = useLatelyDecidedQuery(today);
  if (!data?.length) return null;
  return (
    <PhoneListSection
      title="Lately"
      count={data.length}
      aside={<button type="button" onClick={onSeeAll} className="cursor-pointer rounded-md font-semibold text-primary-600 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:text-primary-300">See all</button>}
    >
      {data.map(({ id, instanceId, title, action, actorName, at }) => {
        const status = RUN_STATUS[action === 'APPROVE' ? 'approved' : 'sent_back'];
        return (
          <PhoneListRow key={id} id={id} title={title} avatar={<PhoneAvatar icon={ClipboardCheck} status={status} />} onOpen={() => void navigate(`/checklists/${instanceId}`, { viewTransition: true })}>
            <span>{status.label} by {actorName === user?.name ? 'you' : actorName || 'someone'} · {doneDay(Date.parse(at), now)}</span>
          </PhoneListRow>
        );
      })}
    </PhoneListSection>
  );
};
