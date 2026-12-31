import { useLayoutEffect, useRef } from 'react';
import { slideMarker } from './slideMarker';

/** The tint behind the current page in a side menu. It glides over from the page it marked before. The row holding it is `relative isolate`. */
export const NavHighlight = () => {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => slideMarker(ref.current), []);
  return <span ref={ref} aria-hidden="true" className="absolute inset-0 -z-10 origin-top-left rounded-lg bg-primary-500/10 dark:bg-primary-500/15" />;
};
