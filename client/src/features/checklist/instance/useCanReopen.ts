import { createContext, useContext } from 'react';
import { useAuth } from '../../../context/AuthContext';
import type { ChecklistInstanceItem } from '../../../api/checklistInstances';

/** True while the person filling a run may still change any answer: the run is theirs and not submitted yet. */
export const FillerCanChangeContext = createContext(false);

export const useCanReopen = (): boolean => {
  const isAdmin = useAuth().user?.role === 'ADMIN';
  const fillerCanChange = useContext(FillerCanChangeContext);
  return isAdmin || fillerCanChange;
};

/** Whether to remind someone of their earlier answer: only when the question was handed back to them, not when they took it back themselves. */
export const useAskedAgain = (item: Pick<ChecklistInstanceItem, 'isDone' | 'sendBackNote'>): boolean => {
  const fillerCanChange = useContext(FillerCanChangeContext);
  return !item.isDone && (!!item.sendBackNote || !fillerCanChange);
};
