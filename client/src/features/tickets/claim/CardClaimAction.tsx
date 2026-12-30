import { useState } from 'react';
import { Hand } from 'lucide-react';
import { Button } from '../../../components';
import { useAuth } from '../../../context/AuthContext';
import { haptic } from '../../../lib/haptics';
import { useHeadClaimTicketMutation } from '../hook';
import { HeadAssignDialog } from './HeadAssignDialog';
import { canClaim, canHeadDecide } from './ticketClaim';
import { useClaimTicket } from './useClaimTicket';
import type { Ticket } from '../../../api/ticket';

interface CardClaimActionProps {
  ticket: Ticket;
  departmentName?: string;
}

export const CardClaimAction = ({ ticket, departmentName }: CardClaimActionProps) => {
  const { user } = useAuth();
  const { claim, isClaiming } = useClaimTicket(ticket);
  const headClaim = useHeadClaimTicketMutation();
  const [assigning, setAssigning] = useState(false);

  const mine = canClaim(user, ticket);
  const head = canHeadDecide(user, ticket);
  const claimedByMe = !!user && ticket.headClaimedBy === user.id;

  const takeCharge = () => {
    haptic('tap');
    headClaim.mutate({ id: ticket.id }, { onSuccess: () => setAssigning(true) });
  };

  if (mine) {
    return (
      <Button variant="primary" size="sm" isLoading={isClaiming} onClick={() => { void claim(); }} className="h-9 shrink-0 font-display font-semibold max-sm:h-11 max-sm:w-full">
        {!isClaiming && <Hand size={16} aria-hidden />}
        Claim
      </Button>
    );
  }

  if (!head) return null;

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        isLoading={headClaim.isPending}
        onClick={() => (claimedByMe ? setAssigning(true) : takeCharge())}
        className="h-9 shrink-0 font-display font-semibold max-sm:h-11 max-sm:w-full"
      >
        {!headClaim.isPending && <Hand size={16} aria-hidden />}
        {claimedByMe ? 'Assign' : 'Claim and assign'}
      </Button>
      {assigning && <HeadAssignDialog ticket={ticket} departmentName={departmentName} onClose={() => setAssigning(false)} />}
    </>
  );
};
