import { useRef, type ReactNode } from 'react';
import { useTabSlide } from '../../lib/useTabSlide';

interface TabSlideProps {
  /** Where the picked tab sits in its bar. */
  at: number;
  className?: string;
  children: ReactNode;
}

/** What a row of tabs or sections switches. It slides and fades in from the side of the tab that was picked. */
export const TabSlide = ({ at, className, children }: TabSlideProps) => {
  const ref = useRef<HTMLDivElement>(null);
  useTabSlide(ref, at);
  return <div ref={ref} className={className}>{children}</div>;
};
