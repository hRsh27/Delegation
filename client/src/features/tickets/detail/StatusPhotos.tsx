import { PhotoTile } from '../../../components/thumbImage';
import { UPLOADS_BASE } from '../../../lib/uploadsBase';
import type { TicketAttachment } from '../../../api/ticket';

interface StatusPhotosProps {
  photos: TicketAttachment[] | undefined;
  noun: string;
  onPreview: (url: string, group?: string[]) => void;
}

/** The photos sent with one update, as small tiles that open together. */
export const StatusPhotos = ({ photos, noun, onPreview }: StatusPhotosProps) => {
  if (!photos?.length) return null;
  const group = photos.map((p) => `${UPLOADS_BASE}${p.url}`);
  return (
    <div className="grid grid-cols-[repeat(auto-fill,3.5rem)] gap-1.5">
      {photos.map((photo, i) => (
        <PhotoTile
          key={photo.id}
          src={group[i]!}
          alt={`${noun} ${i + 1} of ${group.length}`}
          live={photo.captureMethod === 'LIVE'}
          onOpen={() => onPreview(group[i]!, group)}
        />
      ))}
    </div>
  );
};
