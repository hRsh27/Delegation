import type { ReactNode } from 'react';

/** A quiet action in words, at the end of a heading. */
export const TextButton = ({ disabled, onClick, children }: { disabled?: boolean; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="-my-2 flex min-h-9 shrink-0 cursor-pointer items-center rounded-md text-sm font-display font-semibold text-primary-600 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-11 dark:text-primary-300"
  >
    {children}
  </button>
);
