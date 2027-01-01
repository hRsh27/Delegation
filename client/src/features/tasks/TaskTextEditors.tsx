import { useEffect, useState, type ChangeEvent } from 'react';
import { DETAIL_TITLE_CLASS } from '../../components/detailLayout';
import { useAutoGrow } from '../../lib/useAutoGrow';
import { PhoneTextField } from './phone/form/PhoneTextField';
import { TaskDescriptionField } from './TaskDescriptionField';

type SaveState = 'idle' | 'saving' | 'error';

const NotSaved = ({ onRetry }: { onRetry: () => void }) => (
  <p role="alert" className="flex items-center gap-2 t-meta font-display font-medium text-danger">
    Not saved.
    <button
      type="button"
      onClick={onRetry}
      className="inline-flex items-center h-8 pointer-coarse:h-11 px-2 -my-1 pointer-coarse:-my-2.5 rounded-md font-semibold underline-offset-2 hover:underline cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
    >
      Retry
    </button>
  </p>
);

const useAutoSavedText = (value: string, save: (next: string) => Promise<unknown>) => {
  const [text, setText] = useState(value);
  const [prevValue, setPrevValue] = useState(value);
  const [state, setState] = useState<SaveState>('idle');

  if (value !== prevValue) {
    setPrevValue(value);
    if (state === 'idle') setText(value);
  }

  const commit = (next: string) => {
    setState('saving');
    save(next).then(
      () => {
        setText((cur) => (cur.trim() === next.trim() ? next : cur));
        setState('idle');
      },
      () => setState('error'),
    );
  };

  return { text, setText, state, commit, dirty: state === 'error' || (state === 'idle' && text !== value) };
};

interface EditorProps {
  value: string;
  onSave: (val: string) => Promise<unknown>;
  onDirtyChange: (dirty: boolean) => void;
  /** Shorter text is not saved, and the field says so. */
  minLength?: number;
}

export const TitleEditor = ({ value, onSave, onDirtyChange, isViewMode, phone = false, minLength = 1 }: EditorProps & { isViewMode: boolean; phone?: boolean }) => {
  const { text, setText, state, commit, dirty } = useAutoSavedText(value, onSave);
  const [emptyError, setEmptyError] = useState(false);
  const [tooShort, setTooShort] = useState(false);
  const ref = useAutoGrow(text);
  const onChange = (e: ChangeEvent<HTMLTextAreaElement>) => { setText(e.target.value); if (emptyError) setEmptyError(false); if (tooShort) setTooShort(false); };
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  if (isViewMode) {
    return <h2 className={DETAIL_TITLE_CLASS}>{value}</h2>;
  }

  const handleBlur = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setText(value);
      setEmptyError(true);
      return;
    }
    setEmptyError(false);
    if (trimmed !== value && trimmed.length < minLength) { setTooShort(true); return; }
    if (trimmed !== value || state === 'error') commit(trimmed);
    else if (text !== value) setText(value);
  };

  if (phone) {
    return (
      <PhoneTextField
        isTitle
        label="Title"
        value={text}
        onChange={onChange}
        onBlur={handleBlur}
        placeholder="What needs to be done?"
        error={emptyError ? "Title can't be empty" : tooShort ? `Use at least ${minLength} characters` : state === 'error' && <NotSaved onRetry={() => commit(text.trim())} />}
      />
    );
  }

  return (
    <div className="flex flex-col gap-1 flex-1 min-w-0">
      <textarea
        ref={ref}
        value={text}
        rows={1}
        onChange={onChange}
        onBlur={handleBlur}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
        placeholder="Delegation title"
        aria-label="Delegation title"
        aria-invalid={emptyError || state === 'error'}
        className="block t-title font-display font-bold leading-snug w-full px-3 py-1 -ml-3 rounded-md border-0 bg-transparent text-text resize-none overflow-hidden outline-none transition-colors duration-150 ease-out focus:bg-surface-hover/50 focus:ring-2 focus:ring-primary-500/30"
      />
      {emptyError && <p role="alert" className="t-meta font-display font-medium text-danger">Title can't be empty</p>}
      {state === 'error' && <NotSaved onRetry={() => commit(text.trim())} />}
    </div>
  );
};

export const DescriptionEditor = ({ value, onSave, onDirtyChange, phone = false, minLength = 0 }: EditorProps & { phone?: boolean }) => {
  const { text, setText, state, commit, dirty } = useAutoSavedText(value, onSave);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const [tooShort, setTooShort] = useState(false);
  const onBlur = () => {
    if (text === value && state !== 'error') return;
    if (text.trim().length < minLength) setTooShort(true);
    else commit(text);
  };

  if (phone) {
    return (
      <PhoneTextField
        label="Details"
        value={text}
        onChange={(e) => { setText(e.target.value); setTooShort(false); }}
        onBlur={onBlur}
        placeholder="Add more detail"
        error={tooShort ? `Use at least ${minLength} characters` : state === 'error' && <NotSaved onRetry={() => commit(text)} />}
      />
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <TaskDescriptionField
        value={text}
        onChange={setText}
        onBlur={onBlur}
        rows={3}
        placeholder="Add more detail…"
      />
      {state === 'error' && <NotSaved onRetry={() => commit(text)} />}
    </div>
  );
};
