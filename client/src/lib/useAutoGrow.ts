import { useLayoutEffect, useRef } from 'react';

/** Keeps a textarea as tall as its text. */
export const useAutoGrow = (value: string) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return ref;
};
