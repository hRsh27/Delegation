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

/** The list, with the open record and its neighbours beside it where there is room. */
export const SplitView = ({ side, wideSide = false, children }: { side: ReactNode; wideSide?: boolean; children: ReactNode }) => (
  <div className={cn('flex flex-col gap-4 xl:grid xl:items-start xl:gap-6', wideSide ? 'xl:grid-cols-[minmax(0,1fr)_27rem]' : 'xl:grid-cols-[minmax(0,1fr)_25rem]')}>
    <div className="flex min-w-0 flex-col gap-4">{children}</div>
    <div className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-4">{side}</div>
  </div>
);
