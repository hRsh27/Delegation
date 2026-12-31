import { useState } from 'react';
import type { CaptureMethod } from '../../api/ticket';

/** Photos picked for a status change or an update, before it is sent. */
export const useStagedPhotos = () => {
  const [photos, setPhotos] = useState<File[]>([]);
  const [method, setMethod] = useState<CaptureMethod>('GALLERY');
  return {
    photos,
    /** What to send along: nothing at all when there are no photos. */
    payload: photos.length ? { captureMethod: method, files: photos } : {},
    onAddPhotos: (files: FileList | null, from: CaptureMethod) => {
      if (!files?.length) return;
      const added = Array.from(files);
      setPhotos((prev) => [...prev, ...added]);
      setMethod(from);
    },
    onRemovePhoto: (index: number) => setPhotos((prev) => prev.filter((_, i) => i !== index)),
    clear: () => setPhotos([]),
  };
};
