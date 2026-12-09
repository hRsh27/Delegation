import { useRef } from 'react';
import { Camera, ImageUp, Trash2 } from 'lucide-react';
import { Avatar } from './Avatar';
import { Loader } from '../loaders';
import { Dropdown } from '../dropdown';

interface AvatarUploadProps {
  name: string;
  src?: string | null;
  onUpload: (file: File) => void;
  onRemove?: () => void;
  isUploading?: boolean;
  isRemoving?: boolean;
  /** A medium avatar with a camera badge (no side links), for a form's preview card. */
  compact?: boolean;
}

export const AvatarUpload = ({ name, src, onUpload, onRemove, isUploading, isRemoving, compact = false }: AvatarUploadProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const busy = Boolean(isUploading || isRemoving);

  const pickFile = () => inputRef.current?.click();

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      className="hidden"
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) onUpload(file);
        e.target.value = '';
      }}
    />
  );

  if (compact) {
    const badge = (
      <button
        type="button"
        onClick={src && onRemove ? undefined : pickFile}
        disabled={busy}
        aria-label={src ? 'Change or remove profile picture' : 'Upload profile picture'}
        className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full border-2 border-surface bg-primary-600 text-white transition-colors duration-150 hover:bg-primary-700 focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer outline-none after:absolute after:-inset-2.5 after:content-['']"
      >
        {busy ? <Loader size="sm" variant="white" /> : <Camera className="size-3" strokeWidth={2.5} aria-hidden />}
      </button>
    );
    return (
      <div className="relative shrink-0">
        <Avatar name={name} src={src} size="lg" />
        {src && onRemove ? (
          <Dropdown
            title="Profile picture"
            trigger={badge}
            items={[
              { label: 'Change photo', icon: ImageUp, onClick: pickFile },
              { label: 'Remove photo', icon: Trash2, onClick: onRemove, variant: 'destructive' },
            ]}
          />
        ) : (
          badge
        )}
        {fileInput}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative group/avatar shrink-0">
        <Avatar name={name} src={src} size="xl" />
        <button
          type="button"
          onClick={pickFile}
          disabled={busy}
          className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white opacity-0 group-hover/avatar:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 cursor-pointer disabled:cursor-not-allowed outline-none"
          aria-label="Change profile picture"
        >
          {isUploading ? <Loader size="sm" variant="white" /> : <Camera className="w-5 h-5" />}
        </button>
        {fileInput}
      </div>

      <div className="flex flex-col gap-1.5">
        <p className="t-meta font-medium text-text-secondary">Profile picture</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={pickFile}
            disabled={busy}
            className="t-meta font-display font-medium text-primary-600 dark:text-primary-400 hover:underline disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline cursor-pointer"
          >
            {src ? 'Change photo' : 'Upload photo'}
          </button>
          {src && onRemove && (
            <>
              <span className="text-text-light">·</span>
              <button
                type="button"
                onClick={onRemove}
                disabled={busy}
                className="t-meta font-display font-medium text-danger hover:underline disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline cursor-pointer"
              >
                {isRemoving ? 'Removing…' : 'Remove'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
