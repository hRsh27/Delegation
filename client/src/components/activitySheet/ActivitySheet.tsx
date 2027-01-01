import { Lock } from 'lucide-react';
import { ActivityFeed, FullChangeLog } from '../activityTimeline';
import { SidePanel } from '../sidePanel';

interface ActivitySheetProps {
  entityType: 'Ticket' | 'Task';
  entityId: string;
  code: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ActivitySheet = ({ entityType, entityId, code, open, onOpenChange }: ActivitySheetProps) => (
  <SidePanel open={open} onClose={() => onOpenChange(false)} title="Activity log" description={code}>
    {open && (
      <>
        <ActivityFeed entityType={entityType} entityId={entityId} />
        <FullChangeLog entityType={entityType} entityId={entityId} />
        <p className="flex items-start gap-1.5 t-meta font-display text-text-muted">
          <Lock size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          Newest first. Entries can't be changed, and old ones are cleared after a while.
        </p>
      </>
    )}
  </SidePanel>
);
