import { useLiveOnlyAttachments } from '../../lib/useLiveOnlyAttachments';
import { useRef } from 'react';
import { Paperclip, Camera } from 'lucide-react';
import { LivePhotoTrigger } from '../checklist/instance/LivePhotoTrigger';
import { cn } from '@/lib/utils';
import { ACCEPTED_ATTACHMENT_TYPES } from './taskAttachmentDisplay';

const BTN_CLASS =
  'inline-flex items-center gap-1.5 h-8 pointer-coarse:h-11 px-2.5 pointer-coarse:px-3.5 rounded-lg t-meta font-display font-semibold text-text-secondary hover:text-text hover:bg-surface-hover transition-colors duration-150 ease-out cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:opacity-50 disabled:cursor-not-allowed shrink-0 [-webkit-tap-highlight-color:transparent]';

/** In a popup the two share the row as real buttons. */
const BOXED_CLASS = 'flex-1 justify-center border border-border pointer-fine:h-10 hover:border-border-hover hover:bg-surface';

interface AttachFilesToolbarProps {
  onFiles: (files: FileList) => void;
  disabled?: boolean;
  boxed?: boolean;
}

export const AttachFilesToolbar = ({ onFiles, disabled, boxed = false }: AttachFilesToolbarProps) => {
  const button = cn(BTN_CLASS, boxed && BOXED_CLASS);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const liveOnly = useLiveOnlyAttachments();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) onFiles(e.target.files);
    e.target.value = '';
  };

  return (
    <div className={cn('flex items-center', boxed ? 'flex-row-reverse gap-2' : 'gap-1')}>
      <input ref={fileInputRef} type="file" accept={liveOnly ? ACCEPTED_ATTACHMENT_TYPES.replace(',image/*', '').replace(',video/*', '') : ACCEPTED_ATTACHMENT_TYPES} multiple className="hidden" onChange={handleChange} />

      <button type="button" disabled={disabled} className={button} onClick={() => fileInputRef.current?.click()}>
        <Paperclip size={16} aria-hidden />
        {boxed ? 'Upload file' : 'File'}
      </button>
      {disabled ? (
        <button type="button" disabled className={button}>
          <Camera size={16} aria-hidden />
          {boxed ? 'Camera' : 'Photo'}
        </button>
      ) : (
        <LivePhotoTrigger className={button} multiple={false} onFiles={(files) => { if (files?.length) onFiles(files); }}>
          <Camera size={16} aria-hidden />
          {boxed ? 'Camera' : 'Photo'}
        </LivePhotoTrigger>
      )}
    </div>
  );
};
