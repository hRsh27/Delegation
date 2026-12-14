import type { ScoreReportRow, Scores, TrendPeriod } from '../../../api/scores';
import type { ScoreModule } from '../../../lib/scoreLabels';

export const MODULES: readonly ScoreModule[] = ['checklist', 'ticket', 'delegation'];

export const MODULE_COLOR: Record<ScoreModule, string> = {
  checklist: 'var(--color-activity-checklist)',
  ticket: 'var(--color-activity-ticket)',
  delegation: 'var(--color-activity-delegation)',
};

const DAY_MS = 86_400_000;
const spanDays = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;

/** Days for a month or less, weeks up to a quarter, months beyond. */
export const trendPeriodFor = (from: string, to: string): TrendPeriod => {
  const days = spanDays(from, to);
  if (days <= 31) return 'day';
  if (days <= 120) return 'week';
  return 'month';
};

export interface Outcome { onTime: number; late: number; notDone: number; open: number; due: number }

/** Where every due item ended up, the same four buckets for each module. */
export const outcomeOf = (scores: Scores, module: ScoreModule): Outcome => {
  const block = scores[module];
  const late = 'late' in block && typeof block.late === 'number' ? block.late : 0;
  const notDone = block.notDone ?? 0;
  const onTime = block.onTime;
  const open = 'open' in block && typeof block.open === 'number' ? block.open : Math.max(0, block.due - onTime - late - notDone);
  return { onTime, late, notDone, open, due: block.due };
};

export const delta = (now: number | null | undefined, before: number | null | undefined): number | null =>
  now == null || before == null ? null : Math.round((now - before) * 10) / 10;

export interface RankRow { id: string; name: string; score: number; due: number; meta?: string }

/** Rows with work in the window, best first. Rows the server marks unrankable are left out. */
export const rankRows = (rows: readonly ScoreReportRow[], meta?: (row: ScoreReportRow) => string | undefined): RankRow[] =>
  rows
    .filter((r) => r.rankable !== false && r.overall != null && (r.totalDue ?? 0) > 0 && !r.left && !r.inactive)
    .map((r) => ({ id: r.id, name: r.name, score: r.overall as number, due: r.totalDue ?? 0, meta: meta?.(r) }))
    .sort((a, b) => b.score - a.score || b.due - a.due || a.name.localeCompare(b.name));

/** Best and weakest few, with no row in both lists when there are only a handful. */
export const splitRank = (rows: readonly RankRow[], size: number) => {
  const top = rows.slice(0, size);
  const bottom = rows.slice(Math.max(size, rows.length - size)).reverse();
  return { top, bottom };
};

export type PillTone = 'good' | 'bad' | 'neutral' | 'brand';

/** Green from 85, red under 65, the brand tint in between, grey with no score. */
export const pillToneFor = (score: number | null | undefined): PillTone => {
  if (score == null) return 'neutral';
  if (score >= 85) return 'good';
  return score < 65 ? 'bad' : 'brand';
};

export const scoreTone = (score: number | null | undefined) => {
  if (score == null) return 'text-text-muted';
  if (score >= 85) return 'text-success';
  if (score >= 65) return 'text-text';
  return 'text-danger';
};

export const scoreFill = (score: number) => (score >= 85 ? 'bg-success' : score >= 65 ? 'bg-primary-500' : 'bg-danger');
