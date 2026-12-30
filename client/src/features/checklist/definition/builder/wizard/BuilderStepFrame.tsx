import { useEffect, useRef, type ReactNode } from 'react';

interface BuilderStepFrameProps {
  stepIndex: number;
  stepCount: number;
  title: string;
  description: string;
  children: ReactNode;
}

/** The stepper above already names the step, so its heading and hint are for screen readers only. */
export const BuilderStepFrame = ({ stepIndex, stepCount, title, description, children }: BuilderStepFrameProps) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const active = document.activeElement;
    if (!active || active === document.body || frameRef.current?.contains(active)) return;
    headingRef.current?.focus();
  }, [stepIndex]);

  return (
    <div ref={frameRef} className="flex flex-col gap-4 sm:gap-5">
      <header className="sr-only">
        <span>Step {stepIndex + 1} of {stepCount}</span>
        <h2 ref={headingRef} tabIndex={-1}>{title}</h2>
        <p>{description}</p>
      </header>
      {children}
    </div>
  );
};
