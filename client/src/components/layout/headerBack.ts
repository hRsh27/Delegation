import { useSyncExternalStore } from 'react';

export interface HeaderBack {
  label: string;
  onBack: () => void;
  /** Takes the place of the page's name on a phone, such as the record being looked at. */
  title?: string;
  /** Puts a search button in the place of the bell on a phone. */
  onSearch?: () => void;
}

let current: HeaderBack | null = null;
const listeners = new Set<() => void>();

/** A page sets the back action shown in the app header on phones (null clears it). */
export const setHeaderBack = (next: HeaderBack | null) => {
  current = next;
  listeners.forEach((notify) => notify());
};

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
};

export const useHeaderBack = () => useSyncExternalStore(subscribe, () => current, () => null);
