import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { backMemory } from './backMemory';

/** The place of this page in the history, with a name for one thing on it. */
export const useBackSlot = (name: string) => `${useLocation().key}|${name}`;

/** State that is still there when Back returns to this page, and starts fresh on a new visit. */
export const useKeptOnBack = <T>(name: string, initial: T | (() => T)) => {
  const slot = useBackSlot(name);
  const [value, setValue] = useState<T>(() => (backMemory.has(slot) ? backMemory.get<T>(slot)! : initial instanceof Function ? initial() : initial));
  useEffect(() => backMemory.set(slot, value), [slot, value]);
  return [value, setValue] as const;
};
