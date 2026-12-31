import { useState, type ReactNode } from 'react';
import { Loader2, Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { haptic } from '../../lib/haptics';
import { Collapse } from '../collapse';
import { NOTE_FIELD_CLASS } from '../textarea';
import { ToggleChip } from '../toggleChip';

const MAX_LENGTH = 1000;

interface RemarkComposerProps {
  isSending: boolean;
  /** The words stay in the box when this fails. */
  onSend: (text: string) => Promise<unknown>;
  /** Ready-made lines, offered while the box is empty. */
  suggestions?: readonly string[];
  /** Opens under the box once someone starts to write, such as a photo picker. */
  extras?: ReactNode;
  hasExtras?: boolean;
}

/** One line to write in, with Send beside it. The rest opens only when it is tapped. */
export const RemarkComposer = ({ isSending, onSend, suggestions = [], extras, hasExtras = false }: RemarkComposerProps) => {
  const [text, setText] = useState('');
  const [started, setStarted] = useState(false);
  const trimmed = text.trim();
  const canSend = !!trimmed && !isSending;

  const send = async () => {
    if (!canSend) return;
    haptic('tap');
    try {
      await onSend(trimmed);
      setText('');
      setStarted(false);
    } catch {
      // The error is already on screen, and the words are still in the box.
    }
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-end gap-2">
        <textarea
          aria-label="Write a remark"
          placeholder="Write a remark"
          value={text}
          rows={1}
          maxLength={MAX_LENGTH}
          enterKeyHint="enter"
          onFocus={() => setStarted(true)}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') void send(); }}
          className={cn(NOTE_FIELD_CLASS, 'max-h-40 min-w-0 flex-1 field-sizing-content')}
        />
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
      {(suggestions.length > 0 || extras) && (
        <Collapse open={started || !!trimmed || hasExtras} innerClassName="flex flex-col">
          <div className="flex flex-col gap-2 pt-2">
            {!trimmed && suggestions.length > 0 && (
              <div role="group" aria-label="Quick remarks" className="flex flex-wrap gap-1.5">
                {suggestions.map((line) => <ToggleChip key={line} on={false} onClick={() => setText(line)}>{line}</ToggleChip>)}
              </div>
            )}
            {extras}
          </div>
        </Collapse>
      )}
    </div>
  );
};
