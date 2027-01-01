import type { Checklist } from '../../../api/ticket';
import { useAuth } from '../../../context/AuthContext';
import { PhoneChecklist } from '../../tasks/phone/PhoneChecklist';
import { useDeleteChecklistMutation } from '../hook';
import { TicketChecklistItemRow } from '../TicketChecklistItemRow';

export const PhoneTicketChecklist = ({ checklist, ticketId, assigneeId }: { checklist: Checklist; ticketId: string; assigneeId: string | null }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'PC';
  const remove = useDeleteChecklistMutation(ticketId);
  return (
    <PhoneChecklist
      title={checklist.title}
      items={checklist.items}
      canWork={(item) => isAdmin || (!!user && (item.assigneeId ?? assigneeId) === user.id)}
      onDelete={user?.role === 'ADMIN' ? () => remove.mutate(checklist.id) : undefined}
      isDeleting={remove.isPending}
      renderItem={(item, canWork) => <TicketChecklistItemRow key={item.id} asRow item={item} ticketId={ticketId} isAdmin={isAdmin} canWork={canWork} />}
    />
  );
};
