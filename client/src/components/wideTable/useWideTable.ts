import { useLayoutEffect, useRef, type RefObject } from 'react';

const near = (a: number, b: number) => Math.abs(a - b) < 1;

/** Keeps the floating headings and the bar of a `WideTable` in step with its rows, without drawing it again. */
export const useWideTable = (scrollerRef: RefObject<HTMLDivElement | null>, columnsKey: string) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const [frame, scroller, head, bar] = [frameRef.current, scrollerRef.current, headRef.current, barRef.current];
    const table = scroller?.querySelector('table');
    const copy = head?.querySelector('table');
    const track = bar?.firstElementChild;
    if (!frame || !scroller || !head || !bar || !table || !copy || !(track instanceof HTMLElement)) return;

    const columns = [...table.querySelectorAll<HTMLElement>('thead th')];
    const copies = [...copy.querySelectorAll<HTMLElement>('thead th')];

    // Each side answers a scroll of the other with one of its own, a moment late. Taking that for the user's would pull the
    // first one back, so a side that is where it was last put is left alone.
    let rowsPut = -1;
    let barPut = -1;
    const onRows = () => {
      head.scrollLeft = scroller.scrollLeft;
      if (near(scroller.scrollLeft, rowsPut)) return;
      rowsPut = -1;
      bar.scrollLeft = scroller.scrollLeft;
      barPut = bar.scrollLeft;
    };
    const onBar = () => {
      if (near(bar.scrollLeft, barPut)) return;
      barPut = -1;
      scroller.scrollLeft = bar.scrollLeft;
      rowsPut = scroller.scrollLeft;
    };

    const fit = () => {
      const widths = columns.map((th) => th.getBoundingClientRect().width);
      const width = table.offsetWidth;
      const fits = scroller.scrollWidth - scroller.clientWidth <= 1;
      copies.forEach((th, i) => { th.style.width = `${widths[i]}px`; th.style.minWidth = '0'; });
      copy.style.width = `${width}px`;
      track.style.width = `${width}px`;
      bar.hidden = fits;
      head.scrollLeft = scroller.scrollLeft;
      bar.scrollLeft = scroller.scrollLeft;
      barPut = bar.scrollLeft;
    };
    fit();

    const sizes = new ResizeObserver(fit);
    [scroller, table, ...columns.slice(0, 1)].forEach((el) => sizes.observe(el));
    const passed = new IntersectionObserver(([entry]) => {
      frame.toggleAttribute('data-stuck', !entry.isIntersecting && entry.boundingClientRect.top < (entry.rootBounds?.bottom ?? 0) / 2);
    });
    if (frame.firstElementChild) passed.observe(frame.firstElementChild);
    scroller.addEventListener('scroll', onRows, { passive: true });
    bar.addEventListener('scroll', onBar, { passive: true });
    return () => {
      sizes.disconnect();
      passed.disconnect();
      scroller.removeEventListener('scroll', onRows);
      bar.removeEventListener('scroll', onBar);
    };
  }, [scrollerRef, columnsKey]);

  return { frameRef, headRef, barRef };
};
