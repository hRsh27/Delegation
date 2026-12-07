import { createContext, useContext } from 'react';
import type { ChecklistVerificationStatus } from '../../../api/checklistInstances';

const PhotoRemovalContext = createContext(false);

export const PhotoRemovalProvider = PhotoRemovalContext.Provider;

export const usePhotosRemovable = (): boolean => useContext(PhotoRemovalContext);

export const isSubmittedStatus = (status: ChecklistVerificationStatus): boolean =>
  status === 'PENDING_APPROVAL' || status === 'APPROVED';
