import { useEffect, useRef, useState } from 'react';

/**
 * True while the app's main scroller is moving down past the top of the page, false again as soon as it
 * moves back up. Floating phone chrome (the + button, the reminder pill) uses it to step out of the way
 * of the rows being read.
 */
export const useHideOnScroll = (): boolean => {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    let frame = 0;
    const onScroll = (event: Event) => {
      const scroller = event.target;
      if (!(scroller instanceof HTMLElement) || !scroller.hasAttribute('data-app-scroll')) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = scroller.scrollTop;
        const delta = y - lastY.current;
        if (y < 80 || delta < -6) setHidden(false);
        else if (delta > 6) setHidden(true);
        lastY.current = y;
      });
    };
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, []);

  return hidden;
};
