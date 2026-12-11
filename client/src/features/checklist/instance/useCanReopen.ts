import { createContext, useContext } from 'react';
import { useAuth } from '../../../context/AuthContext';

/** True while the person filling a run may still change any answer: the run is theirs and not submitted yet. */
export const FillerCanChangeContext = createContext(false);

export const useCanReopen = (): boolean => {
  const isAdmin = useAuth().user?.role === 'ADMIN';
  const fillerCanChange = useContext(FillerCanChangeContext);
  return isAdmin || fillerCanChange;
};
