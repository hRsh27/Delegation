import { useSyncExternalStore } from 'react';
import { latestStep, nextRedo, nextUndo, subscribeUndo } from './undoRedo';

/** The next step back and forward for one page or record; null when there is none. */
export const useUndoHistory = (scope: string) => ({
  undoable: useSyncExternalStore(subscribeUndo, () => nextUndo(scope)),
  redoable: useSyncExternalStore(subscribeUndo, () => nextRedo(scope)),
});

export const useLatestStep = () => useSyncExternalStore(subscribeUndo, latestStep);
