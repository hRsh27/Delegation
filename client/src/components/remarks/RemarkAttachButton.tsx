import { useRef, type ChangeEvent } from 'react';
import { FileText, Image, Paperclip } from 'lucide-react';
import { useLiveOnlyAttachments } from '../../lib/useLiveOnlyAttachments';
import { Dropdown } from '../dropdown';
import { BOX_BUTTON_CLASS } from './boxButton';

interface RemarkAttachButtonProps {
  photosOnly?: boolean;
  disabled?: boolean;
  onFiles: (files: FileList) => void;
}

/** Picks something already on the device. It asks which kind first only when there is a choice. */
export const RemarkAttachButton = ({ photosOnly = false, disabled, onFiles }: RemarkAttachButtonProps) => {
  const galleryRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const liveOnly = useLiveOnlyAttachments();
  if (photosOnly && liveOnly) return null;

  const take = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) onFiles(e.target.files);
    e.target.value = '';
  };
  const onlyKind = photosOnly ? galleryRef : liveOnly ? fileRef : null;

  return (
    <>
      <input ref={galleryRef} type="file" accept={photosOnly ? 'image/*' : 'image/*,video/*'} multiple className="hidden" onChange={take} />
      <input ref={fileRef} type="file" accept=".pdf,.csv" multiple className="hidden" onChange={take} />
      {onlyKind ? (
        <button type="button" disabled={disabled} onClick={() => onlyKind.current?.click()} aria-label={photosOnly ? 'Choose photos' : 'Attach a file'} className={BOX_BUTTON_CLASS}>
          {photosOnly ? <Image size={20} aria-hidden="true" /> : <Paperclip size={20} aria-hidden="true" />}
        </button>
      ) : (
        <Dropdown
          title="Add to the remark"
          trigger={(
            <button type="button" disabled={disabled} aria-label="Attach a photo or a file" className={BOX_BUTTON_CLASS}>
              <Paperclip size={20} aria-hidden="true" />
            </button>
          )}
          items={[
            { label: 'Photo or video', hint: 'From the gallery', icon: Image, onClick: () => galleryRef.current?.click() },
            { label: 'File', hint: 'PDF or CSV', icon: FileText, onClick: () => fileRef.current?.click() },
          ]}
        />
      )}
    </>
  );
};
