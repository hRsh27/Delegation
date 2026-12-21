import { FAIR_FROM, GOOD_FROM } from '../../../lib/scoreBands';
import type { StatusKind } from '../../dashboard/StatusFigureStats';

export const formatCount = (n: number) => (Number.isInteger(n) ? n.toLocaleString() : n.toFixed(1));

export const COUNT_HEAD_CLASS = 'w-28 min-w-28 px-3 py-2.5 text-right t-meta font-display font-semibold text-text-secondary whitespace-nowrap';
export const COUNT_CELL_CLASS = 'w-28 min-w-28 px-3 py-2 text-right align-middle';

/** Header help for the answers column: it judges the answers given, and missed checklists are not in it. */
export const ANSWERS_OK_HELP = 'Of the answers given in the checklists that were filled, how many were OK. Critical questions count twice. Missed checklists are not in this figure: they show in the fill column.';

/** Below this share of checklists filled, the answers figure is shown in grey: too little was filled for it to say much. */
export const ANSWERS_OK_MIN_FILL = 0.5;

export const lowFill = (filled: number | undefined, due: number | undefined) =>
  filled !== undefined && due !== undefined && due > 0 && filled / due < ANSWERS_OK_MIN_FILL;

export const countText = (done: number | undefined, due: number | undefined) =>
  done === undefined || due === undefined || due === 0 ? '' : `${formatCount(done)}/${formatCount(due)}`;

export type FillBand = 'good' | 'fair' | 'low';

export const fillBand = (pct: number): FillBand => (pct >= GOOD_FROM ? 'good' : pct >= FAIR_FROM ? 'fair' : 'low');

export const FILL_TONE: Record<FillBand, { text: string; bar: string }> = {
  good: { text: 'text-vivid-green-text', bar: 'bg-vivid-green' },
  fair: { text: 'text-gold-deep dark:text-gold', bar: 'bg-gold' },
  low: { text: 'text-vivid-red-text', bar: 'bg-vivid-red' },
};

export const fillTone = (pct: number) => FILL_TONE[fillBand(pct)];

const BAND_KIND: Record<FillBand, StatusKind> = { good: 'completed', fair: 'due', low: 'late' };

export const fillKind = (pct: number | null | undefined): StatusKind => (pct == null ? 'total' : BAND_KIND[fillBand(pct)]);
