import { ActivitySheet } from '../../../components/activitySheet';
import { FullChangeLog, PhoneActivityFeed } from '../../../components/activityTimeline';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { PhonePage } from '../../tasks/phone/PhonePage';
import { ticketCode } from '../ticketDisplay';

interface TicketActivitySheetProps {
  ticketId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const TicketActivitySheet = ({ ticketId, open, onOpenChange }: TicketActivitySheetProps) => {
  const isPhone = useIsPhone();
  if (!isPhone) return <ActivitySheet entityType="Ticket" entityId={ticketId} code={ticketCode(ticketId)} open={open} onOpenChange={onOpenChange} />;
  return open && (
    <PhonePage title="Activity log" description={ticketCode(ticketId)} leave="back" onLeave={() => onOpenChange(false)}>
      <PhoneActivityFeed entityType="Ticket" entityId={ticketId} noun="ticket" />
      <FullChangeLog entityType="Ticket" entityId={ticketId} />
      <p className="px-1 text-sm text-text-muted">Entries can't be changed, and old ones are cleared after a while.</p>
    </PhonePage>
  );
};
