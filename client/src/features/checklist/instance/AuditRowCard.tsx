import { memo, useCallback, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ban, Check, Store, TriangleAlert, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { IconChip, ImageLightbox, PANEL_CLASS } from '../../../components';
import { UPLOADS_BASE } from '../../../lib/uploadsBase';
import { PhotoTile } from '../../../components/thumbImage';
import { PhotoThumbs } from '../../verification/PhotoThumbs';
import { AccessoryTile } from './ChecklistInstanceItemAuditCard';
import { formatDate, formatTimeOnly } from '../checklistDisplay';
import type { AuditHistoryRow } from '../../../api/checklistInstances';

const noop = () => {};

const personName = (row: AuditHistoryRow) => {
  const name = `${row.personFirstName} ${row.personLastName ?? ''}`.trim();
  return row.personIsActive === false ? `${name} (left)` : name;
};

/** One person checked on a team check: what they had on, what was missing, and the photos. */
export const AuditRowCard = memo(({ row }: { row: AuditHistoryRow }) => {
  const missing = row.accessories.filter(a => !a.checked).length;
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const closePreview = useCallback(() => setPreviewSrc(null), []);
  const rowGallery = useMemo(() => row.images.map((img) => `${UPLOADS_BASE}${img.url}`), [row.images]);
  return (
    <article className={cn(PANEL_CLASS, 'flex flex-col gap-3 p-3.5 sm:p-4')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex flex-col gap-0.5">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-text">
            <User size={14} className="text-text-muted shrink-0" aria-hidden />
            <span className="truncate">{personName(row) || 'Unknown person'}</span>
          </h3>
          <p className="t-meta text-text-muted">
            {row.itemLabel} · {row.checklistTitle}
          </p>
          <p className="flex items-center gap-1.5 t-meta text-text-muted flex-wrap">
            {row.storeName && <span className="inline-flex items-center gap-1"><Store size={12} aria-hidden />{row.storeName}</span>}
            <span>{formatDate(row.periodStart)}{row.completedAt ? ` · checked ${formatTimeOnly(row.completedAt)}` : ''}</span>
          </p>
        </div>
        {row.isNotApplicable ? (
          <IconChip icon={Ban} tone="bg-solid-muted" label="Not applicable" className="shrink-0" />
        ) : row.accessories.length > 0 && (
          <IconChip
            icon={missing === 0 ? Check : TriangleAlert}
            tone={missing === 0 ? 'bg-success-strong' : 'bg-alert'}
            label={missing === 0 ? 'All in order' : `${missing} missing`}
            className="shrink-0"
          />
        )}
      </div>

      {row.accessories.length > 0 && !row.isNotApplicable && (
        <ul className="flex flex-wrap gap-2">
          {row.accessories.map(a => (
            <li key={a.name}>
              <AccessoryTile name={a.name} checked={a.checked} missing={!a.checked} interactive={false} onToggle={noop} critical={!!a.isCritical} />
            </li>
          ))}
        </ul>
      )}

      {row.images.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {row.images.map((img, i) => (
            <li key={img.id} className="size-16">
              <PhotoTile
                src={`${UPLOADS_BASE}${img.url}`}
                alt={img.originalFilename ?? `photo ${i + 1} from the check of ${personName(row)}`}
                live={img.captureMethod === 'LIVE'}
                onOpen={() => setPreviewSrc(`${UPLOADS_BASE}${img.url}`)}
                className="rounded-lg"
              />
            </li>
          ))}
        </ul>
      )}

      {row.remarks && (
        <div className="flex flex-col gap-1">
          <p className="t-meta font-semibold text-text-secondary">{row.isNotApplicable ? 'Reason' : 'Remarks'}</p>
          <p className="text-sm text-text-secondary whitespace-pre-wrap break-words">{row.remarks}</p>
        </div>
      )}
      {!!row.proofs?.length && (
        <div className="flex flex-col gap-1">
          <p className="t-meta font-semibold text-text-secondary">Prescription or other proof</p>
          <PhotoThumbs files={row.proofs.map(({ id, url, mimeType, originalFilename }) => ({ id, url, mimeType, name: originalFilename }))} label={`Proof for ${personName(row)}`} />
        </div>
      )}
      {previewSrc && createPortal(<ImageLightbox src={previewSrc} onClose={closePreview} images={rowGallery} onChange={setPreviewSrc} />, document.body)}
    </article>
  );
});
AuditRowCard.displayName = 'AuditRowCard';
