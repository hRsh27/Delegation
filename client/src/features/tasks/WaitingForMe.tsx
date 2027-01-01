import { Link } from 'react-router';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import { canApproveTicket, stageOf, taskApprovalSubject } from '../../lib/ticketApproval';
import { useApprovers } from '../checklist/useApprovalCover';
import { usePendingTasksQuery } from '../verification/usePendingTasksQuery';
import { CARD_CLASS } from '@/components/card';
import { cn } from '@/lib/utils';

/** Tells a department head that finished work is waiting for them, so they need not go looking for it. */
export const WaitingForMe = () => {
  const approvers = useApprovers();
  const { data } = usePendingTasksQuery('pending_approval');
  const count = (data?.data ?? []).filter((t) => stageOf(t) === 'HOD' && canApproveTicket(approvers, taskApprovalSubject(t))).length;
  if (!count) return null;
  return (
    <Link
      to="/tickets/approvals?status=finished"
      className={cn(CARD_CLASS, 'flex min-h-11 items-center gap-2 border border-transparent px-3 t-meta font-display font-semibold text-text outline-none transition-colors duration-150 hover:border-border-hover focus-visible:ring-2 focus-visible:ring-primary-500/40')}
    >
      <ShieldCheck className="size-4 shrink-0 text-status-verify" aria-hidden="true" />
      <span className="min-w-0 flex-1">{count === 1 ? '1 delegation is' : `${count} delegations are`} waiting for your approval</span>
      <ChevronRight className="size-4 shrink-0 text-text-muted" aria-hidden="true" />
    </Link>
  );
};
