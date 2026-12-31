import { useState } from 'react';

/** Keeps showing the last value while `held`, so a change made behind a popup is seen once the popup closes. */
export const useHeldWhile = <T,>(value: T, held: boolean): T => {
  const [kept, setKept] = useState(value);
  if (!held && kept !== value) setKept(value);
  return held ? kept : value;
};
