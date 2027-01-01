import { Suspense, lazy, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { Modal } from '../../../components';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { ApprovalCoverSkeleton } from '../../checklist/ApprovalCoverSkeleton';
import { coverState } from '../../checklist/coverState';
import { useApprovalCoverQuery } from '../../checklist/useApprovalCover';
import { PhonePage } from '../../tasks/phone/PhonePage';
import { ToolbarButton } from '../../workPage/WorkToolbar';

const ApprovalCoverCard = lazy(() => import('../../checklist/ApprovalCoverCard').then((m) => ({ default: m.ApprovalCoverCard })));

const TITLE = 'Approval cover';
const ABOUT = 'Going on leave? Let someone else approve for you.';

/** Says whether someone approves for this head while they are away, and opens the settings for it. */
export const CoverButton = () => {
  const isPhone = useIsPhone();
  const { data } = useApprovalCoverQuery();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const settings = <Suspense fallback={<ApprovalCoverSkeleton />}><ApprovalCoverCard bare={!isPhone} /></Suspense>;
  return (
    <>
      <ToolbarButton label={TITLE} icon={CalendarClock} text={data ? `${TITLE}: ${coverState([...data.given, ...data.received]).label.toLowerCase()}` : TITLE} onClick={() => setOpen(true)} />
      {isPhone
        ? open && <PhonePage title={TITLE} description={ABOUT} leave="back" onLeave={close}>{settings}</PhonePage>
        : <Modal open={open} onClose={close} title={TITLE} description={ABOUT} size="lg">{settings}</Modal>}
    </>
  );
};
