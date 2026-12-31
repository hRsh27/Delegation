import { useState } from 'react';
import { ChevronDown, History, MessageSquarePlus, Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, IconChip } from '../../../components';
import { Avatar } from '../../../components/avatar';
import { Collapse } from '../../../components/collapse';
import { NOTE_FIELD_CLASS } from '../../../components/textarea';
import { formatDayTime } from '../../../lib/dateFormat';
import { freshnessOf, lastWorkTouchOf, progressUpdatesOf, timeAgo } from '../../../lib/ticketProgress';
import { useSharedNow } from '../../../lib/useSharedNow';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { ReasonSheet } from '../../../components/reasonSheet';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { useStagedPhotos } from '../useStagedPhotos';
import { useTicketProgressMutation } from '../hook';
import { PhotoAttachments } from '../TicketStatusRemarkDialog';
import { StatusPhotos } from './StatusPhotos';
import type { CaptureMethod, Ticket } from '../../../api/ticket';
import { RollingCount } from '../../../components/rollingCount';

interface ProgressUpdatesPanelProps {
  ticket: Ticket;
  canPost: boolean;
  onPreview: (url: string, group?: string[]) => void;
  /** The person looking, who reads as "You" on a phone. */
  viewerId?: string;
}

const MAX_LENGTH = 1000;
const VISIBLE_UPDATES = 3;
const QUICK_UPDATES = ['About half done', 'Waiting for a reply', 'Almost finished', 'Need some help'];

const TEXT_BUTTON =
  'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 t-meta font-display font-semibold text-text-secondary outline-none transition-colors duration-150 hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:h-11';

const Composer = ({ ticketId, onPosted }: { ticketId: string; onPosted: () => void }) => {
  const postMut = useTicketProgressMutation(ticketId);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [method, setMethod] = useState<CaptureMethod>('GALLERY');
  const trimmed = text.trim();
  const canSend = trimmed.length > 0 && !postMut.isPending;

  const send = () => {
    if (!canSend) return;
    postMut.mutate(
      { remark: trimmed, captureMethod: photos.length ? method : undefined, files: photos },
      { onSuccess: () => { setText(''); setPhotos([]); onPosted(); } },
    );
  };

  const addPhotos = (files: FileList | null, m: CaptureMethod) => {
    if (!files || !files.length) return;
    setPhotos((prev) => [...prev, ...Array.from(files)]);
    setMethod(m);
  };

  return (
    <div className="flex flex-col gap-2 py-1">
      <textarea
        aria-label="Work update"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') send(); }}
        rows={2}
        maxLength={MAX_LENGTH}
        placeholder="e.g. Replaced the cable. Testing it now."
        className={NOTE_FIELD_CLASS}
      />
      {!trimmed && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick updates">
          {QUICK_UPDATES.map((line) => (
            <button
              key={line}
              type="button"
              onClick={() => setText(line)}
              className="h-8 cursor-pointer rounded-lg border border-border/60 bg-surface px-3 t-meta font-display font-semibold text-text-secondary outline-none transition-colors duration-150 hover:border-border-hover focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:h-11"
            >
              {line}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PhotoAttachments photos={photos} onAddPhotos={addPhotos} onRemovePhoto={(i) => setPhotos((prev) => prev.filter((_, idx) => idx !== i))} />
        <Button size="sm" onClick={send} isLoading={postMut.isPending} isSuccess={postMut.isSuccess} disabled={!canSend} className="ml-auto font-display">
          {!postMut.isPending && <Send aria-hidden="true" />}
          Post
        </Button>
      </div>
    </div>
  );
};

const UpdateSheet = ({ ticketId, onClose }: { ticketId: string; onClose: () => void }) => {
  const postMut = useTicketProgressMutation(ticketId);
  const { photos, payload, onAddPhotos, onRemovePhoto } = useStagedPhotos();
  return (
    <ReasonSheet
      title="What is happening?"
      description="Everyone on this ticket sees it."
      reasons={QUICK_UPDATES}
      ownLabel="Write your own"
      placeholder="For example: replaced the cable, testing it now."
      confirmLabel="Post update"
      isSubmitting={postMut.isPending}
      attachments={<PhotoAttachments plain photos={photos} onAddPhotos={onAddPhotos} onRemovePhoto={onRemovePhoto} />}
      dirty={photos.length > 0}
      onCancel={onClose}
      onConfirm={(remark) => postMut.mutate({ remark, ...payload }, { onSuccess: onClose })}
    />
  );
};

/** What the person doing the work said on the way. The writing box stays closed until it is asked for. */
export const ProgressUpdatesPanel = ({ ticket, canPost, onPreview, viewerId }: ProgressUpdatesPanelProps) => {
  const now = useSharedNow();
  const isPhone = useIsPhone();
  const [writing, setWriting] = useState(false);
  const [showEarlier, setShowEarlier] = useState(false);
  const updates = progressUpdatesOf(ticket);
  const hiddenCount = updates.length - VISIBLE_UPDATES;
  const lastTouch = lastWorkTouchOf(ticket);
  const stale = !!lastTouch && freshnessOf(lastTouch, now) === 'stale';

  if (!canPost && updates.length === 0 && !stale) return null;

  return (
    <section aria-label="Work updates" className="flex flex-col gap-2">
      <div className="flex flex-col">
        <div className="flex min-h-8 flex-wrap items-center gap-2">
          <h3 className="t-card font-display font-bold text-text">
            Updates{updates.length > 0 && <span className="font-semibold tabular-nums text-text-muted"> <RollingCount value={updates.length} /></span>}
          </h3>
          {stale && lastTouch && <IconChip icon={History} tone="bg-alert" label={`Nothing since ${timeAgo(lastTouch, now)}`} />}
          {canPost && (
            <button type="button" onClick={() => setWriting((v) => !v)} aria-expanded={isPhone ? undefined : writing} className={cn(TEXT_BUTTON, 'ml-auto -mr-2.5')}>
              {(isPhone || !writing) && <MessageSquarePlus className="size-4" aria-hidden="true" />}
              {writing && !isPhone ? 'Cancel' : 'Add update'}
            </button>
          )}
        </div>
        {canPost && isPhone && writing && <UpdateSheet ticketId={ticket.id} onClose={() => setWriting(false)} />}
        {canPost && !isPhone && <Collapse open={writing}><Composer ticketId={ticket.id} onPosted={() => setWriting(false)} /></Collapse>}
      </div>

      {updates.length > 0 && (
        <ol className="flex flex-col gap-3">
          {(showEarlier ? updates : updates.slice(0, VISIBLE_UPDATES)).map((update) => {
            const name = update.changedByUser?.firstName ?? 'Someone';
            const shownName = isPhone && viewerId && update.changedBy === viewerId ? 'You' : name;
            return (
              <li key={update.id} className="flex gap-3">
                {isPhone ? <PhoneAvatar name={name} size="sm" /> : <Avatar name={name} size="xs" />}
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3 t-meta">
                    <span className="font-display font-semibold text-text">{shownName}</span>
                    <time dateTime={update.createdAt} className="tabular-nums text-text-muted">{formatDayTime(new Date(update.createdAt))}</time>
                  </p>
                  {update.remark && <p className="t-card leading-relaxed whitespace-pre-wrap break-words text-text-secondary">{update.remark}</p>}
                  <StatusPhotos photos={update.photos} noun="progress photo" onPreview={onPreview} />
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {hiddenCount > 0 && (
        <button type="button" onClick={() => setShowEarlier((v) => !v)} aria-expanded={showEarlier} className={cn(TEXT_BUTTON, 'self-start -ml-2.5')}>
          {showEarlier ? 'Show fewer' : `Show ${hiddenCount} earlier ${hiddenCount === 1 ? 'update' : 'updates'}`}
          <ChevronDown className={cn('size-4 transition-transform duration-150', showEarlier && 'rotate-180')} aria-hidden="true" />
        </button>
      )}
    </section>
  );
};
