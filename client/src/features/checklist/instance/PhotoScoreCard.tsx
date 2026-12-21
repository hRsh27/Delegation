import { Camera, ImageUp } from 'lucide-react';
import { haptic } from '../../../lib/haptics';
import {
  useDeleteChecklistInstanceImageMutation,
  useScoreChecklistInstanceImageMutation,
  useSetChecklistInstanceItemDoneMutation,
  useUploadChecklistInstanceImagesMutation,
} from '../hook';
import { IconChip } from '../../../components';
import { cn } from '@/lib/utils';
import { ChecklistItemCardHeader } from './ChecklistItemCardHeader';
import { ItemCardShell } from './ItemCardShell';
import { ItemError } from './ItemError';
import { ItemActionButton } from './ItemActionButton';
import { EvidenceThumb } from './EvidenceThumb';
import { CaptureButton, UploadingHint } from './CaptureButton';
import { FailedPhotoNote } from './FailedPhotoNote';
import { ScoreButtons } from './ScoreButtons';
import { MAX_LIVE_PHOTOS } from './cameraSupport';
import { isEarlierPhoto, photosInRound, useRoundStart } from './correctionRound';
import { isFailedPhoto, passingPhotos } from '../photoQuality';
import type { ChecklistInstanceItem } from '../../../api/checklistInstances';
import type { CaptureMethod } from '../../../api/ticket';

interface PhotoScoreCardProps {
  item:       ChecklistInstanceItem;
  instanceId: string;
  canWork:    boolean;
  isLocked:   boolean;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** A rating question that scores each photo: take the photos, give each one stars, finish with their average. */
export const PhotoScoreCard = ({ item, instanceId, canWork, isLocked }: PhotoScoreCardProps) => {
  const setItemDone = useSetChecklistInstanceItemDoneMutation(instanceId);
  const uploadImages = useUploadChecklistInstanceImagesMutation(instanceId);
  const deleteImage = useDeleteChecklistInstanceImageMutation(instanceId);
  const scoreImage = useScoreChecklistInstanceImageMutation(instanceId);

  const scale = item.ratingScale ?? 5;
  const roundStart = useRoundStart(item);
  const images = (item.images ?? []).filter((i) => i.purpose === 'GENERAL');
  const clear = passingPhotos(images);
  const failedCount = images.length - clear.length;
  const qualifying = item.requiresLivePhoto ? clear.filter((i) => i.captureMethod === 'LIVE').length : clear.length;
  const scored = clear.filter((i) => i.score != null).length;
  // Counted up across the photos: three photos out of 5 are worth 15, and 5 + 4 + 3 scores 12.
  const earned = clear.reduce((sum, img) => sum + (img.score ?? 0), 0);
  const possible = clear.length * scale;
  const percent = possible > 0 ? Math.round((earned / possible) * 100) : 0;
  const photoRoom = Math.max(0, Math.min(item.maxImageCount ?? MAX_LIVE_PHOTOS, MAX_LIVE_PHOTOS) - photosInRound(clear, roundStart).length);
  const editing = canWork && !isLocked && !item.isDone;

  const needMore = Math.max(0, item.requiredImageCount - qualifying);
  const unscored = clear.length - scored;
  const ready = needMore === 0 && unscored === 0 && clear.length > 0;
  const blockedReason = uploadImages.isPending
    ? 'Wait for the upload to finish'
    : needMore > 0
      ? `Add ${plural(needMore, item.requiresLivePhoto ? 'more live photo' : 'more photo')}`
      : unscored > 0
        ? `Score ${plural(unscored, 'more photo')}`
        : null;

  const handleFiles = (files: FileList | null, captureMethod: CaptureMethod) => {
    if (!files || !files.length) return;
    uploadImages.mutate({ itemId: item.id, files: Array.from(files), captureMethod });
  };

  const score = (imageId: string, value: number) => {
    haptic('tap');
    scoreImage.mutate({ id: imageId, score: value });
  };

  return (
    <ItemCardShell isLocked={isLocked}>
      <IconChip
        icon={Camera}
        tone={needMore === 0 ? 'bg-success' : 'bg-warning'}
        className="self-start max-w-full"
        label={`${qualifying}/${item.requiredImageCount} ${item.requiredImageCount === 1 ? 'photo' : 'photos'}${item.requiresLivePhoto ? ' (live only)' : ''}${item.maxImageCount != null ? ` · max ${item.maxImageCount}` : ''}`}
      />

      <ChecklistItemCardHeader
        item={item}
        interactive={canWork && !isLocked}
        reopenPending={setItemDone.isPending}
        onReopen={() => setItemDone.mutate({ itemId: item.id, isDone: false })}
        hidePhotoBadge
      />

      {images.length > 0 && (
        <ol className="flex flex-col gap-2" aria-label="Photos and their scores">
          {images.map((img, index) => {
            const failed = isFailedPhoto(img);
            const earlier = isEarlierPhoto(img, roundStart);
            return (
              <li key={img.id} className={cn('flex flex-wrap items-center gap-3 rounded-xl border p-2', failed ? 'border-danger/30 bg-danger/[0.04]' : 'border-border/60')}>
                <EvidenceThumb
                  image={img}
                  siblings={images}
                  earlier={earlier}
                  onDelete={editing && !earlier ? deleteImage.mutate : undefined}
                  deleting={deleteImage.isPending && deleteImage.variables === img.id}
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="t-meta font-display font-semibold text-text-secondary">
                    Photo {index + 1}
                    {failed ? ' · Failed the check, not counted' : img.score == null && !editing ? ' · Not scored' : ''}
                  </span>
                  {!failed && (
                    <ScoreButtons
                      value={img.score ?? null}
                      scale={scale}
                      interactive={editing}
                      subject={`photo ${index + 1}`}
                      onScore={(value) => score(img.id, value)}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {clear.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="t-card font-display font-bold tabular-nums text-text">Score {earned} of {possible}</p>
            <p className="t-meta font-display font-semibold tabular-nums text-text-muted">
              {unscored > 0 ? `${scored} of ${clear.length} photos scored · ` : ''}{percent}%
            </p>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={possible}
            aria-valuenow={earned}
            aria-label={`Score ${earned} of ${possible}`}
            className="h-2 overflow-hidden rounded-full bg-surface-hover"
          >
            <div
              className={cn('h-full w-full origin-left rounded-full transition-transform duration-500 ease-out', unscored === 0 ? 'bg-success' : 'bg-primary-500')}
              style={{ transform: `scaleX(${percent / 100})` }}
            />
          </div>
        </div>
      )}

      <FailedPhotoNote count={failedCount} needsMore={needMore > 0} />

      {editing && (
        <div className="flex flex-col gap-2">
          <ItemError error={uploadImages.error} fallback="Couldn't upload that." />
          <ItemError error={scoreImage.error} fallback="Couldn't save that score." />
          <ItemError error={setItemDone.error} fallback="Couldn't finish this question." />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <CaptureButton
                icon={Camera}
                label="Take photo"
                ariaLabel={`Take photo: ${item.label}`}
                live
                burst
                limit={photoRoom}
                accept="image/*"
                disabled={uploadImages.isPending || photoRoom <= 0}
                onFiles={handleFiles}
              />
              {!item.requiresLivePhoto && (
                <CaptureButton
                  icon={ImageUp}
                  label="Gallery"
                  ariaLabel={`Gallery photo: ${item.label}`}
                  live={false}
                  accept="image/*"
                  disabled={uploadImages.isPending || photoRoom <= 0}
                  onFiles={handleFiles}
                />
              )}
              {uploadImages.isPending && <UploadingHint progress={uploadImages.progress} />}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {blockedReason && !uploadImages.isPending && (
                <span id={`${item.id}-complete-hint`} className="t-meta font-display font-medium text-text-muted">{blockedReason}</span>
              )}
              <ItemActionButton
                disabled={!ready || uploadImages.isPending || scoreImage.isPending}
                aria-label={`Mark complete: ${item.label}`}
                aria-describedby={blockedReason && !uploadImages.isPending ? `${item.id}-complete-hint` : undefined}
                onClick={() => { haptic('tap'); setItemDone.mutate({ itemId: item.id, isDone: true }); }}
                isLoading={setItemDone.isPending}
              >
                Mark complete
              </ItemActionButton>
            </div>
          </div>
        </div>
      )}
    </ItemCardShell>
  );
};
