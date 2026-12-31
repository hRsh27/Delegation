import { useState } from 'react';
import { History } from 'lucide-react';
import { IconChip } from '../../../components';
import { RemarkComposer, RemarksSection } from '../../../components/remarks';
import { freshnessOf, lastWorkTouchOf, timeAgo } from '../../../lib/ticketProgress';
import { useSharedNow } from '../../../lib/useSharedNow';
import type { CaptureMethod, Ticket } from '../../../api/ticket';
import { useAddTicketRemarkMutation, useTicketProgressMutation } from '../hook';
import { PhotoAttachments } from '../TicketStatusRemarkDialog';
import { StatusPhotos } from './StatusPhotos';
import { ticketRemarks } from './ticketRemarks';

const QUICK_UPDATES = ['About half done', 'Waiting for a reply', 'Almost finished', 'Need some help'];

/** The person doing the work can send photos too, and it counts as a sign that the work is moving. */
const WorkerComposer = ({ ticketId }: { ticketId: string }) => {
  const post = useTicketProgressMutation(ticketId);
  const [photos, setPhotos] = useState<File[]>([]);
  const [captureMethod, setCaptureMethod] = useState<CaptureMethod>('GALLERY');

  const send = async (remark: string) => {
    await post.mutateAsync({ remark, captureMethod: photos.length ? captureMethod : undefined, files: photos });
    setPhotos([]);
  };

  return (
    <RemarkComposer
      isSending={post.isPending}
      onSend={send}
      suggestions={QUICK_UPDATES}
      hasExtras={photos.length > 0}
      extras={(
        <PhotoAttachments
          photos={photos}
          onAddPhotos={(files, method) => {
            if (!files?.length) return;
            setPhotos((was) => [...was, ...Array.from(files)]);
            setCaptureMethod(method);
          }}
          onRemovePhoto={(at) => setPhotos((was) => was.filter((_, i) => i !== at))}
        />
      )}
    />
  );
};

const EveryoneComposer = ({ ticketId }: { ticketId: string }) => {
  const add = useAddTicketRemarkMutation(ticketId);
  return <RemarkComposer isSending={add.isPending} onSend={add.mutateAsync} />;
};

interface TicketRemarksProps {
  ticket: Ticket;
  /** This person is doing the work right now. */
  isWorking: boolean;
  /** The work is going on, so a long silence is worth pointing out. */
  inProgress: boolean;
  onPreview: (url: string, group?: string[]) => void;
}

/** Everything said on a ticket, from the person doing the work and from everyone else. Once it is closed it is only read. */
export const TicketRemarks = ({ ticket, isWorking, inProgress, onPreview }: TicketRemarksProps) => {
  const now = useSharedNow();
  const lastTouch = inProgress ? lastWorkTouchOf(ticket) : null;
  const stale = !!lastTouch && freshnessOf(lastTouch, now) === 'stale';
  const composer = isWorking ? <WorkerComposer ticketId={ticket.id} /> : <EveryoneComposer ticketId={ticket.id} />;

  return (
    <RemarksSection
      remarks={ticketRemarks(ticket).map(({ photos, ...remark }) => ({
        ...remark,
        media: <StatusPhotos photos={photos} noun="progress photo" onPreview={onPreview} />,
      }))}
      notice={stale && lastTouch && <IconChip icon={History} tone="bg-alert" label={`No work update since ${timeAgo(lastTouch, now)}`} />}
      composer={ticket.status === 'CLOSED' ? undefined : composer}
    />
  );
};
