const SURFACE =
  'rounded-2xl border border-border/60 dark:border-white/[0.06] bg-surface hover:border-primary-500/50 focus-visible:border-primary-500/50 cursor-pointer [-webkit-tap-highlight-color:transparent]';

export const WORK_GRID_CLASS =
  'grid grid-cols-[repeat(auto-fill,minmax(min(100%,20.5rem),20.5rem))] justify-center gap-2 sm:justify-start';

export const WORK_CARD_CLASS = `h-full flex flex-col gap-1.5 p-2.5 focus-visible:outline-none active:scale-[0.985] active:bg-surface-hover/50 transition-all duration-200 ease-out ${SURFACE}`;

export const WORK_BOARD_CARD_CLASS = `group relative flex flex-col gap-2 p-3 sm:p-3.5 select-none active:bg-surface-hover/50 transition-all duration-200 ease-in-out outline-none focus-visible:ring-2 focus-visible:ring-primary-500/30 ${SURFACE}`;

export const WORK_TITLE_CLASS = 'min-w-0 t-card font-display font-semibold text-text tracking-tight leading-snug line-clamp-2 break-words';

export const WORK_NUMBER_CLASS = 'shrink-0 t-meta font-display font-bold tabular-nums text-success';

export const workNumber = (index: number) => String(index + 1).padStart(2, '0');
