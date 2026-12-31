import { cn } from '@/lib/utils';

const XL_GRID_COLS: Record<number, string> = {
  1: 'xl:grid-cols-1',
  2: 'xl:grid-cols-2',
  3: 'xl:grid-cols-3',
  4: 'xl:grid-cols-4',
  5: 'xl:grid-cols-5',
};

export const boardFitsRow = (columns: number) => columns in XL_GRID_COLS;

export const boardRowClass = (columns: number) =>
  cn(
    'flex gap-4 items-stretch overflow-x-auto snap-x snap-mandatory pb-2 -mx-4 px-4 sm:-mx-6 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
    boardFitsRow(columns) && `xl:grid ${XL_GRID_COLS[columns]} xl:overflow-visible xl:snap-none xl:pb-0 xl:mx-0 xl:px-0`,
  );

export const BOARD_COLUMN_CLASS =
  '@container flex flex-col gap-2 h-full rounded-lg border p-2 transition-colors duration-200 ease-in-out flex-1 min-w-[280px] sm:min-w-[320px] snap-start has-data-moving:z-10';

export const BOARD_COLUMN_IDLE = 'border-border/70 bg-surface-hover/40';
export const BOARD_COLUMN_OVER = 'border-primary-400 bg-primary-500/8';
