import { useConfirm } from '../../../components/confirmDialog';
import { haptic } from '../../../lib/haptics';
import type { Ticket } from '../../../api/ticket';
import { useClaimTicketMutation } from '../hook';
import { tatText } from './ticketClaim';

/** Asks first, then takes the ticket. The clock starts at the claim, so a stray tap must not start it. */
export const useClaimTicket = (ticket: Pick<Ticket, 'id' | 'tatHours'>) => {
  const confirm = useConfirm();
  const mutation = useClaimTicketMutation();
  const time = tatText(ticket.tatHours);

  const claim = async () => {
    const ok = await confirm({
      title: 'Claim this ticket?',
      description: `It becomes yours and the clock starts now.${time ? ` You have ${time} to finish it.` : ''}`,
      confirmLabel: 'Claim it',
    });
    if (!ok) return;
    haptic('tap');
    mutation.mutate({ id: ticket.id });
  };

  return { claim, isClaiming: mutation.isPending };
};
