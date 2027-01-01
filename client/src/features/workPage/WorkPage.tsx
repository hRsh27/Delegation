import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { PHONE_PAGE_TINT } from '../tasks/phone/phoneTaskDisplay';

/** A page whose white groups sit on a tint, under one white line of tabs and tools. The same on every screen size. */
export const WorkPage = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="relative isolate -mt-3.5 flex w-full flex-col gap-3 sm:gap-4">
    {/* A shadow fills the page to its edges without making it scroll. */}
    <div aria-hidden="true" className={cn('absolute inset-0 -z-10 shadow-[0_0_0_200vmax_var(--color-coral-50)] dark:shadow-[0_0_0_200vmax_var(--color-background)]', PHONE_PAGE_TINT)} />
    <h1 className="sr-only">{title}</h1>
    {children}
  </div>
);

const SIDE_WIDTH = {
  narrow: 'xl:grid-cols-[minmax(0,1fr)_21.25rem]',
  normal: 'xl:grid-cols-[minmax(0,1fr)_25rem]',
  wide: 'xl:grid-cols-[minmax(0,1fr)_27rem]',
};

/** The list, with the open record and its neighbours beside it where there is room. */
export const SplitView = ({ side, sideWidth = 'normal', children }: { side: ReactNode; sideWidth?: keyof typeof SIDE_WIDTH; children: ReactNode }) => (
  <div className={cn('flex flex-col gap-4 xl:grid xl:items-start xl:gap-6', SIDE_WIDTH[sideWidth])}>
    <div className="flex min-w-0 flex-col gap-4">{children}</div>
    {/* A tall open record gives way to what sits under it, so that is on screen too. */}
    <div className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-4 xl:[&>section:not(:last-child)]:max-h-[calc(100dvh-17rem)]">{side}</div>
  </div>
);
