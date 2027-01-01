import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { PHONE_PAGE_TINT } from '../tasks/phone/phoneTaskDisplay';

/** A page whose white groups sit on a tint, under one white line of tabs and tools. The same on every screen size. */
export const WorkPage = ({ title, bare = false, children }: { title: string; /** Has no `WorkToolbar`, so it keeps the space above its first group. */ bare?: boolean; children: ReactNode }) => (
  <div className={cn('relative isolate flex w-full flex-col gap-3 sm:gap-4', !bare && '-mt-3.5')}>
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
    <div className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-4">{side}</div>
  </div>
);
