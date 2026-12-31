import { useRef, useState } from 'react';
import { LiveCameraDialog } from '../../checklist/instance/LiveCameraDialog';
import { canUseInAppCamera } from '../../checklist/instance/cameraSupport';
import { useLiveOnlyAttachments } from '../../../lib/useLiveOnlyAttachments';
import { noteCameraOpened } from '../../../lib/cameraRecovery';
import { usePublicSettingsQuery } from '../../../lib/maintenance';
import { reportDropped, screenFiles, ticketPhotoRule } from '../../../lib/attachmentRules';
import { useFileDrop } from '../../../lib/useFileDrop';
import { Camera } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useConfirm } from '@/components/confirmDialog';
import { AttachmentGrid, type AttachmentGridItem } from '@/components/attachmentGrid';
import { UploadProgress } from '@/components/uploadProgress';
import { useUploadTicketAttachmentsMutation, useDeleteTicketAttachmentMutation } from '../hook';
import { UPLOADS_BASE } from '../../../lib/uploadsBase';
import type { TicketAttachment } from '../../../api/ticket';
import { RollingCount } from '../../../components/rollingCount';

interface TicketAttachmentsProps {
  ticketId: string;
  attachments: TicketAttachment[];
  canEdit: boolean;
  canRemove: (attachment: TicketAttachment) => boolean;
  onPreview: (url: string) => void;
}

const PHOTO_NOUN = { one: 'photo', many: 'photos' };

export const TicketAttachments = ({ ticketId, attachments, canEdit, canRemove, onPreview }: TicketAttachmentsProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [sending, setSending] = useState(0);
  const upload = useUploadTicketAttachmentsMutation(ticketId, setProgress);
  const remove = useDeleteTicketAttachmentMutation();
  const confirm = useConfirm();
  const liveOnly = useLiveOnlyAttachments();
  const { data: publicSettings } = usePublicSettingsQuery();
  const rule = ticketPhotoRule(publicSettings);
  const [cameraOpen, setCameraOpen] = useState(false);

  const send = (list: File[]) => {
    if (upload.isPending) return;
    const files = screenFiles(list, rule);
    if (!files.length) return;
    setSending(files.length);
    setProgress(0);
    upload.mutate(files, {
      onSuccess: (res) => reportDropped(files.length, res.data.length, rule),
      onSettled: () => setProgress(null),
    });
  };

  const drop = useFileDrop(send, canEdit && !liveOnly && !upload.isPending);

  if (attachments.length === 0 && !canEdit) return null;

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length) send(files);
  };

  const handleRemove = async (attachment: TicketAttachment) => {
    const ok = await confirm({
      title: 'Remove this photo?',
      description: 'It will be taken off the ticket for everyone.',
      confirmLabel: 'Remove photo',
      cancelLabel: 'Keep it',
      variant: 'danger',
    });
    if (ok) remove.mutate(attachment.id);
  };

  const gridItems: AttachmentGridItem[] = attachments.map((a) => ({
    id: a.id,
    url: `${UPLOADS_BASE}${a.url}`,
    mimeType: a.mimeType,
    name: a.originalFilename,
    live: a.captureMethod === 'LIVE',
  }));
  const byId = new Map(attachments.map((a) => [a.id, a]));

  const openPicker = () => (liveOnly && canUseInAppCamera('image/*') ? setCameraOpen(true) : inputRef.current?.click());

  return (
    <section
      className={cn(
        'flex flex-col gap-2 rounded-xl transition-colors duration-150 ease-out',
        drop.active && 'bg-primary-500/5 outline-2 outline-dashed outline-offset-4 outline-primary-400',
      )}
      aria-label="Photos"
      {...drop.bind}
    >
      <div className="flex min-h-8 items-center justify-between gap-2 -mr-2.5 pointer-coarse:-mr-3.5">
        <h3 className="t-card font-display font-bold text-text">
          Photos{attachments.length > 0 && <span className="font-semibold tabular-nums text-text-muted"> <RollingCount value={attachments.length} /></span>}
        </h3>
        {canEdit && (
          <button
            type="button"
            onClick={openPicker}
            disabled={upload.isPending}
            className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 t-meta font-display font-semibold text-text-secondary outline-none transition-colors duration-150 ease-out hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-wait disabled:opacity-50 pointer-coarse:h-11 pointer-coarse:px-3.5"
          >
            <Camera size={16} aria-hidden="true" />
            Add photo
          </button>
        )}
      </div>

      {canEdit && <input ref={inputRef} type="file" accept="image/*" capture={liveOnly ? 'environment' : undefined} multiple className="hidden" onClick={(e) => { if (liveOnly) noteCameraOpened(e.currentTarget, 'photo'); }} onChange={handleFiles} />}
      {cameraOpen && <LiveCameraDialog open onClose={() => setCameraOpen(false)} onCapture={(file) => send([file])} />}

      {attachments.length > 0 && (
        <AttachmentGrid
          items={gridItems}
          onOpen={(item) => onPreview(item.url)}
          canRemove={(item) => { const a = byId.get(item.id); return !!a && canRemove(a); }}
          onRemove={(item) => { const a = byId.get(item.id); if (a) void handleRemove(a); }}
          removing={remove.isPending}
        />
      )}

      {upload.isPending && <UploadProgress count={sending} fraction={progress} noun={PHOTO_NOUN} />}
    </section>
  );
};
