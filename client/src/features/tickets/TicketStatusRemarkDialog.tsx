import { useLiveOnlyAttachments } from '../../lib/useLiveOnlyAttachments';
import { LivePhotoTrigger } from '../checklist/instance/LivePhotoTrigger';
import { Camera, ImageUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ReasonSheet } from '../../components/reasonSheet';
import { useIsPhone } from '../../lib/useMediaQuery';
import { StatusRemarkDialog } from '../../components/statusRemarkDialog';
import { TONE } from '../../components/activityTimeline/activityTones';
import { StatusChip, type StatusChipStatus } from '../../components/statusChip';
import { StatusPhotoThumbnail } from './detail/StatusPhotoThumbnail';
import { updateStep } from './detail/historySteps';
import { HAND_IN_LABEL } from './detail/detailConstants';
import { getTicketStatusLabel } from '../../lib/ticketStatusLabel';
import { useSharedNow } from '../../lib/useSharedNow';
import { timeAgo } from '../../lib/ticketProgress';
import type { Ticket, CaptureMethod } from '../../api/ticket';

interface TicketStatusRemarkDialogProps {
  ticket: Ticket;
  toStatus: Ticket['status'];
  onCancel: () => void;
  onConfirm: (remark: string) => void;
  isSubmitting?: boolean;
  nested?: boolean;
  photos?: File[];
  onAddPhotos?: (files: FileList | null, method: CaptureMethod) => void;
  onRemovePhoto?: (index: number) => void;
}

const chip = (status: Ticket['status']) => <StatusChip status={status.toLowerCase() as StatusChipStatus} label={getTicketStatusLabel(status)} />;

const HISTORY_SHOWN = 2;

const HistoryPreview = ({ statusUpdates }: { statusUpdates: Ticket['statusUpdates'] }) => {
  const now = useSharedNow();
  const recent = (statusUpdates ?? []).slice(0, HISTORY_SHOWN).map(updateStep);
  if (recent.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <span className="t-label">Last updates</span>
      <ul className="flex flex-col gap-2">
        {recent.map(({ id, icon: Icon, tone, label, who, at, remark }) => (
          <li key={id} className="flex gap-2">
            <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full text-white', TONE[tone])} aria-hidden="true">
              <Icon size={12} strokeWidth={2.5} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="flex min-h-5 items-center justify-between gap-2 t-meta">
                <span className="min-w-0 truncate text-text-muted">
                  <span className="font-semibold text-text-secondary">{label}</span>{who && ` by ${who.firstName}`}
                </span>
                {at && <span className="shrink-0 text-text-muted tabular-nums">{timeAgo(at, now)}</span>}
              </p>
              {remark && <p className="truncate t-meta text-text-secondary" title={remark}>{remark}</p>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

const PHOTO_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-1.5 t-meta font-display font-semibold px-3 h-9 pointer-coarse:h-11 rounded-lg border border-border text-text-secondary bg-surface hover:border-primary-400 hover:text-primary-700 cursor-pointer transition-colors duration-150 focus-within:ring-2 focus-within:ring-primary-500/40 [&_svg]:text-primary-600 dark:[&_svg]:text-primary-300';

const PLAIN_PHOTO_BUTTON_CLASS =
  'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg pr-3 text-sm font-display font-semibold text-text-secondary outline-none transition-colors duration-150 ease-out active:text-text focus-within:ring-2 focus-within:ring-primary-500/40';

export const PhotoAttachments = ({
  photos, onAddPhotos, onRemovePhoto, plain = false,
}: {
  photos: File[];
  onAddPhotos: (files: FileList | null, method: CaptureMethod) => void;
  onRemovePhoto: (index: number) => void;
  /** Words without boxes, as on the phone's reason sheets. */
  plain?: boolean;
}) => {
  const liveOnly = useLiveOnlyAttachments();
  const button = plain ? PLAIN_PHOTO_BUTTON_CLASS : PHOTO_BUTTON_CLASS;
  return (
    <div role="group" aria-label="Photos (optional)" className="flex flex-wrap items-center gap-2">
      <LivePhotoTrigger className={button} onFiles={(files) => onAddPhotos(files, 'LIVE')}>
        <Camera size={16} strokeWidth={2.25} />
        <span>{plain ? 'Photo' : 'Camera'}</span>
      </LivePhotoTrigger>
      {!liveOnly && <label className={button}>
        <ImageUp size={16} strokeWidth={2.25} />
        <span>Gallery</span>
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => { onAddPhotos(e.target.files, 'GALLERY'); e.target.value = ''; }}
        />
      </label>}
      {photos.map((file, index) => (
        <StatusPhotoThumbnail
          key={`${file.name}-${file.lastModified}-${index}`}
          file={file}
          index={index}
          onRemove={onRemovePhoto}
        />
      ))}
    </div>
  );
};

interface MoveCopy {
  title: string;
  description: string;
  phoneDescription?: string;
  /** The phone's row for typing it yourself. */
  ownLabel?: string;
  confirmLabel: string;
  suggestions: string[];
  placeholder: string;
  optional?: boolean;
}

const moveCopy = (from: Ticket['status'], to: Ticket['status']): MoveCopy => {
  if (to === 'ON_HOLD') return {
    title: 'Why is it on hold?',
    description: 'The due time keeps running.',
    confirmLabel: 'Put on hold',
    suggestions: ['Waiting for parts', 'Waiting for vendor', 'Waiting for customer', 'Need approval from manager'],
    placeholder: 'What is it waiting for, and until when?',
  };
  if (to === 'PENDING_APPROVAL') return {
    title: 'What was done?',
    description: 'It goes to PC for approval.',
    phoneDescription: 'PC checks it next.',
    ownLabel: 'Write your own',
    confirmLabel: HAND_IN_LABEL,
    suggestions: ['Fixed and checked', 'Part replaced', 'Work finished'],
    placeholder: 'e.g. Replaced the cable and printed a test page.',
  };
  if (from === 'PENDING_APPROVAL' || from === 'CLOSED') return {
    title: from === 'CLOSED' ? 'Why reopen it?' : 'Why is it going back?',
    description: 'The person working on it sees this.',
    confirmLabel: from === 'CLOSED' ? 'Reopen' : 'Send back',
    suggestions: ['Photo missing', 'Not fixed yet', 'Problem came back'],
    placeholder: 'What still needs fixing?',
  };
  const resuming = from === 'ON_HOLD';
  return {
    title: resuming ? 'Resume work' : 'Start work',
    description: 'A remark helps the team, but you can skip it.',
    confirmLabel: resuming ? 'Resume' : 'Start work',
    suggestions: resuming ? ['Parts arrived', 'Got the reply', 'Back on it'] : ['Started working on it', 'Will finish today', 'Checking the problem first'],
    placeholder: resuming ? 'What changed?' : 'What will you do first?',
    optional: true,
  };
};

export const TicketStatusRemarkDialog = ({
  ticket, toStatus, onCancel, onConfirm, isSubmitting, nested,
  photos, onAddPhotos, onRemovePhoto,
}: TicketStatusRemarkDialogProps) => {
  const isPhone = useIsPhone();
  const { phoneDescription, ownLabel, ...copy } = moveCopy(ticket.status, toStatus);
  const attachments = photos && onAddPhotos && onRemovePhoto && (
    <PhotoAttachments plain={isPhone} photos={photos} onAddPhotos={onAddPhotos} onRemovePhoto={onRemovePhoto} />
  );

  if (isPhone) {
    return (
      <ReasonSheet
        title={copy.title}
        description={phoneDescription ?? copy.description}
        reasons={copy.suggestions}
        ownLabel={ownLabel}
        placeholder={copy.placeholder}
        confirmLabel={copy.confirmLabel}
        optional={copy.optional}
        isSubmitting={isSubmitting}
        attachments={attachments}
        dirty={!!photos?.length}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    );
  }
  return (
  <StatusRemarkDialog
    itemTitle={ticket.title}
    from={chip(ticket.status)}
    to={chip(toStatus)}
    {...copy}
    onCancel={onCancel}
    onConfirm={onConfirm}
    isSubmitting={isSubmitting}
    nested={nested}
    attachments={attachments}
    history={!!ticket.statusUpdates?.length && <HistoryPreview statusUpdates={ticket.statusUpdates} />}
  />
  );
};
