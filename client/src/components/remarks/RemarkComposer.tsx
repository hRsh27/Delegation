import { useEffect, useState, type ClipboardEvent } from 'react';
import { Camera, Loader2, Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LivePhotoTrigger } from '../../features/checklist/instance/LivePhotoTrigger';
import { screenFiles, type FileRule } from '../../lib/attachmentRules';
import { haptic } from '../../lib/haptics';
import { useFileDrop } from '../../lib/useFileDrop';
import { useLiveOnlyAttachments } from '../../lib/useLiveOnlyAttachments';
import type { CaptureMethod } from '../../api/ticket';
import { StagedFileChips } from '../attachmentGrid';
import { Collapse } from '../collapse';
import { ToggleChip } from '../toggleChip';
import { UploadProgress } from '../uploadProgress';
import { RemarkAttachButton } from './RemarkAttachButton';
import { BOX_BUTTON_CLASS } from './boxButton';

const MAX_LENGTH = 1000;

export interface RemarkDraft {
  text: string;
  files: File[];
  /** Live only when every photo came straight from the camera. */
  captureMethod?: CaptureMethod;
}

interface RemarkComposerProps {
  isSending: boolean;
  /** The words and the files stay in the box when this fails. */
  onSend: (draft: RemarkDraft) => Promise<unknown>;
  /** What can be sent along. Left out where a remark is only words. */
  attach?: { rule: FileRule; photosOnly?: boolean };
  /** Files alone are not enough: they need a few words with them. */
  needsText?: boolean;
  progress?: number | null;
  /** Ready-made lines, offered while the box is empty. */
  suggestions?: readonly string[];
  /** Tells the page that something unsent would be lost on leaving. Must keep its identity. */
  onUnsentChange?: (unsent: boolean) => void;
}

interface PickedFile { file: File; method: CaptureMethod }

/** One box for a remark, as in a chat: words, camera and files inside it, Send beside it. */
export const RemarkComposer = ({
  isSending, onSend, attach, needsText = false, progress = null, suggestions = [], onUnsentChange,
}: RemarkComposerProps) => {
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<PickedFile[]>([]);
  const [started, setStarted] = useState(false);
  const liveOnly = useLiveOnlyAttachments();

  const trimmed = text.trim();
  const files = picked.map((p) => p.file);
  const hasFiles = files.length > 0;
  const canSend = (!!trimmed || (hasFiles && !needsText)) && !isSending;
  const unsent = !!trimmed || hasFiles;

  useEffect(() => {
    onUnsentChange?.(unsent);
    return () => onUnsentChange?.(false);
  }, [unsent, onUnsentChange]);

  const add = (list: FileList | File[] | null, method: CaptureMethod) => {
    if (!attach || isSending || !list?.length) return;
    const methods = new Map(picked.map((p) => [p.file, p.method]));
    setPicked(screenFiles([...files, ...Array.from(list)], attach.rule).map((file) => ({ file, method: methods.get(file) ?? method })));
  };

  const canPick = !!attach && !liveOnly;
  const drop = useFileDrop((list) => add(list, 'GALLERY'), canPick && !isSending);
  const paste = (e: ClipboardEvent) => {
    if (!canPick || !e.clipboardData.files.length) return;
    e.preventDefault();
    add(e.clipboardData.files, 'GALLERY');
  };

  const send = async () => {
    if (!canSend) return;
    haptic('tap');
    try {
      await onSend({
        text: trimmed,
        files,
        captureMethod: hasFiles ? (picked.every((p) => p.method === 'LIVE') ? 'LIVE' : 'GALLERY') : undefined,
      });
      setText('');
      setPicked([]);
      setStarted(false);
    } catch {
      // The error is already on screen, and everything is still in the box.
    }
  };

  const roomLeft = attach ? attach.rule.maxFiles - files.length : 0;

  return (
    <div className="flex flex-col">
      <div className="flex items-end gap-2">
        <div
          className={cn(
            'flex min-w-0 flex-1 flex-col rounded-lg border border-border bg-surface transition-[border-color,box-shadow] duration-150 ease-out hover:border-border-hover',
            'focus-within:border-primary-500 focus-within:ring-3 focus-within:ring-primary-500/16',
            drop.active && 'border-dashed border-primary-500 bg-primary-500/5',
          )}
          {...drop.bind}
        >
          <Collapse open={hasFiles} innerClassName="flex flex-col">
            <div className="p-2 pb-0">
              {isSending && hasFiles ? (
                <UploadProgress count={files.length} fraction={progress} noun={attach?.photosOnly ? { one: 'photo', many: 'photos' } : undefined} />
              ) : (
                <StagedFileChips
                  files={files}
                  onRemove={(at) => setPicked((was) => was.filter((_, i) => i !== at))}
                  trailing={roomLeft > 0 && (
                    <LivePhotoTrigger
                      burst
                      limit={roomLeft}
                      className="flex size-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border t-meta font-medium text-text-secondary outline-none transition-[border-color,color,scale] duration-150 ease-out hover:border-primary-400 hover:text-primary-700 active:scale-[0.985] focus-within:ring-2 focus-within:ring-primary-500/40 focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:hover:text-primary-300"
                      ariaLabel="Take another photo"
                      onFiles={add}
                    >
                      <Camera size={18} aria-hidden="true" />
                      Another
                    </LivePhotoTrigger>
                  )}
                />
              )}
            </div>
          </Collapse>
          <div className="flex items-end">
            <textarea
              aria-label="Write a remark"
              placeholder="Write a remark"
              value={text}
              rows={1}
              maxLength={MAX_LENGTH}
              enterKeyHint="enter"
              onFocus={() => setStarted(true)}
              onChange={(e) => setText(e.target.value)}
              onPaste={paste}
              onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') void send(); }}
              className="max-h-40 min-h-10.5 min-w-0 flex-1 resize-none bg-transparent py-2.5 pl-3 text-base leading-snug font-medium text-text outline-none field-sizing-content placeholder:font-normal placeholder:text-text-light sm:text-sm"
            />
            {attach && (
              <>
                <RemarkAttachButton photosOnly={attach.photosOnly} disabled={isSending} onFiles={(list) => add(list, 'GALLERY')} />
                <LivePhotoTrigger burst limit={Math.max(1, roomLeft)} className={BOX_BUTTON_CLASS} disabled={isSending} ariaLabel="Take a photo" onFiles={add}>
                  <Camera size={20} aria-hidden="true" />
                </LivePhotoTrigger>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void send()}
          disabled={!canSend}
          aria-label="Send remark"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-primary-600 text-white outline-none transition-[background-color,color,scale] duration-150 ease-out hover:bg-primary-700 active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:bg-surface-active disabled:text-text-light [-webkit-tap-highlight-color:transparent]"
        >
          {isSending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
        </button>
      </div>
      {needsText && hasFiles && !trimmed && <p className="pt-1.5 t-meta text-text-muted">Write a few words to send with it.</p>}
      {suggestions.length > 0 && (
        <Collapse open={(started || hasFiles) && !trimmed} innerClassName="flex flex-col">
          <div role="group" aria-label="Quick remarks" className="flex flex-wrap gap-1.5 pt-2">
            {suggestions.map((line) => <ToggleChip key={line} on={false} onClick={() => setText(line)}>{line}</ToggleChip>)}
          </div>
        </Collapse>
      )}
    </div>
  );
};
