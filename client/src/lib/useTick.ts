import { useEffect, useRef, useState } from 'react';
import { flyTick } from './flyTick';

const TICK_MS = 1200;

/** True for a moment after `isSuccess` turns true. */
export const useTick = (isSuccess: boolean): boolean => {
  const [seen, setSeen] = useState(isSuccess);
  const [ticked, setTicked] = useState(false);
  if (seen !== isSuccess) {
    setSeen(isSuccess);
    setTicked(isSuccess);
  }
  useEffect(() => {
    if (!ticked) return;
    const timer = setTimeout(() => setTicked(false), TICK_MS);
    return () => clearTimeout(timer);
  }, [ticked]);
  return ticked;
};

/** For the mark of an item: when the item gets done, a tick flies from `ref` to the count it joins (`flyTick`). */
export const useDoneTick = <T extends HTMLElement>(done: boolean) => {
  const ticked = useTick(done);
  const ref = useRef<T>(null);
  useEffect(() => { if (ticked) flyTick(ref.current); }, [ticked]);
  return { ticked, ref };
};
