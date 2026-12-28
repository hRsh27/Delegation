import { useState } from 'react';

/** Text being typed over a saved value. It follows the saved value when that changes, as Undo does, but never over unsaved words. */
export const useSavedDraft = (saved: string) => {
  const [draft, setDraft] = useState(saved);
  const [seen, setSeen] = useState(saved);
  if (seen !== saved) {
    setSeen(saved);
    if (draft.trim() === seen.trim()) setDraft(saved);
  }
  return [draft, setDraft] as const;
};
