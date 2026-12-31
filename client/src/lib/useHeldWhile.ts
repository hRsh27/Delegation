import { useEffect, useState } from 'react';

/** How long a popup takes to leave, on the slowest screen. */
const POPUP_LEAVES_MS = 250;

/** The value as it was when a popup opened, until that popup has left the screen. What the popup changed is then seen happening. */
export const useHeldWhile = <T>(value: T, popupOpen: boolean): T => {
  const [held, setHeld] = useState<{ value: T } | null>(null);
  if (popupOpen && !held) setHeld({ value });

  useEffect(() => {
    if (popupOpen || !held) return;
    const timer = setTimeout(() => setHeld(null), POPUP_LEAVES_MS);
    return () => clearTimeout(timer);
  }, [popupOpen, held]);

  return held ? held.value : value;
};
