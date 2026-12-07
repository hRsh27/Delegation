import { useState } from 'react';
import { Mail, Phone, UserPlus } from 'lucide-react';
import { Avatar, Button, InlineError, PANEL_CLASS } from '../../../components';
import { cn } from '@/lib/utils';
import type { AccessRequest } from '../../../api/accessRequests';
import { useAuth } from '../../../context/AuthContext';
import { formatRelativeShort } from '../../notifications/notificationDisplay';
import { usePendingAccessRequests } from './useAccessRequests';
import { DecideAccessDialog, type Decision } from './DecideAccessDialog';
import { pendingHeading, requesterName } from './accessRequestDisplay';

const RequestRow = ({ request, onDecide }: { request: AccessRequest; onDecide: (d: Decision) => void }) => (
  <li className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:px-4">
    <div className="flex min-w-0 flex-1 items-start gap-3">
      <Avatar name={requesterName(request)} size="sm" />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="flex flex-wrap items-baseline gap-x-2 t-card font-display font-bold text-text">
          <span className="line-clamp-2 leading-snug">{requesterName(request)}</span>
          <span className="t-meta font-medium text-text-muted">{formatRelativeShort(request.createdAt)}</span>
        </p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 t-meta text-text-secondary">
          <span className="inline-flex min-w-0 items-center gap-1.5"><Mail size={12} aria-hidden="true" /><span className="break-all">{request.email}</span></span>
          {request.phone && <span className="inline-flex items-center gap-1.5 tabular-nums"><Phone size={12} aria-hidden="true" />{request.phone}</span>}
        </p>
        {request.note && <p className="line-clamp-3 t-meta text-text-muted">{request.note}</p>}
      </div>
    </div>
    <div className="flex shrink-0 gap-2 max-sm:pl-11">
      <Button size="sm" onClick={() => onDecide('approve')} className="pointer-coarse:h-11">Approve</Button>
      <Button size="sm" variant="ghost" onClick={() => onDecide('decline')} className="pointer-coarse:h-11">Decline</Button>
    </div>
  </li>
);

export const AccessRequestsPanel = () => {
  const { user } = useAuth();
  const query = usePendingAccessRequests(user?.role === 'ADMIN');
  const [open, setOpen] = useState<{ request: AccessRequest; decision: Decision } | null>(null);

  if (query.isError) return <InlineError message="Could not load access requests." onRetry={() => void query.refetch()} />;
  const requests = query.data ?? [];
  if (!requests.length) return null;

  return (
    <section id="access-requests" aria-labelledby="access-requests-title" className={cn(PANEL_CLASS, 'flex flex-col overflow-hidden border-primary-500/30')}>
      <header className="flex items-center gap-2 border-b border-border/60 bg-primary-500/8 px-3 py-2.5 sm:px-4">
        <UserPlus size={16} className="text-primary-600 dark:text-primary-400" aria-hidden="true" />
        <h2 id="access-requests-title" className="t-card font-display font-bold text-text">{pendingHeading(requests.length)}</h2>
      </header>
      <ul className="flex flex-col divide-y divide-border/60">
        {requests.map((r) => (
          <RequestRow key={r.id} request={r} onDecide={(decision) => setOpen({ request: r, decision })} />
        ))}
      </ul>
      {open && <DecideAccessDialog decision={open.decision} request={open.request} onClose={() => setOpen(null)} />}
    </section>
  );
};
