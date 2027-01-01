import { useCallback } from 'react';
import { toast } from 'sonner';
import type { Ticket } from '../../../api/ticket';
import { haptic } from '../../../lib/haptics';
import { HOLD_MS, holdMove, undoMove } from '../../tasks/heldMoves';
import { useTicketStatusMoveMutation } from '../hook';

/** Starts or resumes a ticket with one tap and an Undo, no popup. */
export const useTicketQuickMove = () => {
  const { mutateAsync } = useTicketStatusMoveMutation({ silent: true });
  return useCallback((ticket: Pick<Ticket, 'id' | 'status'>) => {
    const toastId = `held-move-${ticket.id}`;
    haptic('tap');
    holdMove(ticket.id, 'IN_PROGRESS' satisfies Ticket['status'], () => {
      toast.dismiss(toastId);
      return mutateAsync({ id: ticket.id, payload: { status: 'IN_PROGRESS' } });
    });
    toast.success(ticket.status === 'ON_HOLD' ? 'Work resumed' : 'Work started', {
      id: toastId,
      duration: HOLD_MS,
      action: { label: 'Undo', onClick: () => undoMove(ticket.id) },
    });
  }, [mutateAsync]);
};
