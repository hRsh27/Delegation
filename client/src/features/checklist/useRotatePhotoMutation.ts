import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiFetch } from '../../api/http';
import { notifyError } from '../../lib/queryHelpers';

/** Where each kind of checklist photo is turned, by the folder its link points to. */
const ENDPOINT_BY_FOLDER = {
  '/uploads/checklist-instances/': '/checklist-instance-images',
  '/uploads/checklist-instance-submissions/': '/checklist-instance-item-submission-images',
} as const;

const endpointOf = (url: string): string | undefined =>
  Object.entries(ENDPOINT_BY_FOLDER).find(([folder]) => url.startsWith(folder))?.[1];

/** A photo on a delegation or ticket has no saved rotation, so it only turns on screen. */
export const canSaveRotation = (url: string): boolean => endpointOf(url) !== undefined;

interface RotateVars {
  id: string;
  url: string;
  quarterTurns: number;
}

/** Every screen that shows checklist photos. */
const PHOTO_KEYS = [['checklist-instances'], ['checklist-reports']];

export const useRotatePhotoMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, url, quarterTurns }: RotateVars) =>
      apiFetch(`${endpointOf(url)}/${id}/rotate`, { method: 'POST', body: JSON.stringify({ quarterTurns }) }),
    onSuccess: () => toast.success('Photo turned for everyone'),
    onError: (err) => notifyError(err, "Couldn't save the turned photo. Try again."),
    onSettled: () => Promise.all(PHOTO_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  });
};
