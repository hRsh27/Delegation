/** The look of an answer button on a question card: Yes/No, and the score buttons on a photo rating. */
export const ANSWER_BASE =
  'group relative flex min-w-0 items-center justify-center gap-2 min-h-11 px-2 sm:px-3 rounded-full border text-sm sm:t-card font-display font-semibold tracking-tight transition-[background-color,border-color,color,box-shadow,transform,scale] duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 active:scale-[0.985] [-webkit-tap-highlight-color:transparent]';

/** A score button: the picked number is filled, so the answer reads at a glance like a saved Yes or No. */
export const ANSWER_SCORE = {
  saved: 'border-primary-600 bg-primary-600 text-white font-bold dark:border-primary-500 dark:bg-primary-500',
  idle: 'border-border/70 bg-surface text-text hover:border-primary-500/40 hover:bg-primary-500/[0.05]',
} as const;
