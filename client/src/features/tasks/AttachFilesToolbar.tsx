import { useLiveOnlyAttachments } from '../../lib/useLiveOnlyAttachments';
import { useRef } from 'react';
import { Paperclip, Camera } from 'lucide-react';
import { LivePhotoTrigger } from '../checklist/instance/LivePhotoTrigger';
import { ACCEPTED_ATTACHMENT_TYPES } from './taskAttachmentDisplay';

const BTN_CLASS =
  'inline-flex items-center gap-1.5 h-8 pointer-coarse:h-11 px-2.5 pointer-coarse:px-3.5 rounded-lg t-meta font-display font-semibold text-text-secondary hover:text-text hover:bg-surface-hover transition-colors duration-150 ease-out cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:opacity-50 disabled:cursor-not-allowed shrink-0 [-webkit-tap-highlight-color:transparent]';

interface AttachFilesToolbarProps {
  onFiles: (files: FileList) => void;
  disabled?: boolean;
}

export const AttachFilesToolbar = ({ onFiles, disabled }: AttachFilesToolbarProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const liveOnly = useLiveOnlyAttachments();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) onFiles(e.target.files);
    e.target.value = '';
  };

  return (
    <div className="flex items-center gap-1">
      <input ref={fileInputRef} type="file" accept={liveOnly ? ACCEPTED_ATTACHMENT_TYPES.replace(',image/*', '').replace(',video/*', '') : ACCEPTED_ATTACHMENT_TYPES} multiple className="hidden" onChange={handleChange} />

      <button type="button" disabled={disabled} className={BTN_CLASS} onClick={() => fileInputRef.current?.click()}>
        <Paperclip size={16} aria-hidden />
        File
      </button>
      {disabled ? (
        <button type="button" disabled className={BTN_CLASS}>
          <Camera size={16} aria-hidden />
          Photo
        </button>
      ) : (
        <LivePhotoTrigger className={BTN_CLASS} multiple={false} onFiles={(files) => { if (files?.length) onFiles(files); }}>
          <Camera size={16} aria-hidden />
          Photo
        </LivePhotoTrigger>
      )}
    </div>
  );
};
