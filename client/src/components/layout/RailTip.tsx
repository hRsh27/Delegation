import type { ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';

/** Names an icon-only sidebar link on hover. */
export const RailTip = ({ label, show, children }: { label: string; show: boolean; children: ReactNode }) => !show ? (
  <div className="flex flex-1 min-w-0">{children}</div>
) : (
  <Tooltip delayDuration={0}>
    <TooltipTrigger asChild>
      <div className="flex flex-1 min-w-0">{children}</div>
    </TooltipTrigger>
    <TooltipContent
      side="right"
      sideOffset={12}
      hideArrow
      className="rounded-lg border border-primary-500/30 bg-primary-700 px-3 py-2 text-sm font-semibold text-white shadow-none dark:bg-primary-600"
    >
      {label}
    </TooltipContent>
  </Tooltip>
);
