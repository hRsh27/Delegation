import type { TeamPerformance, TeamPerformanceRow, TeamPeriod, TeamScore } from '../../../api/exceptions';
import { formatWholePct } from '../../../lib/percent';
import { dayMonthOf } from '../attentionDisplay';
import type { RingCounts } from '../rings/ringView';

export type TeamSpan = 'week' | 'month';
export const TEAM_SPANS: readonly TeamSpan[] = ['week', 'month'];

const SPAN_WORD: Record<TeamSpan, string> = { week: 'Week', month: 'Month' };
export const spanWord = (span: TeamSpan) => SPAN_WORD[span];

export const spanLabel = (span: TeamSpan, period: TeamPeriod) => `${period === 'current' ? 'This' : 'Last'} ${span}`;

export const rangeText = ({ from, to }: { from: string; to: string }) => `${dayMonthOf(from)} to ${dayMonthOf(to)}`;

export const ringOf = ({ filled, missed, open }: TeamScore): RingCounts => ({ filled, missed, pending: open });

/** "18 of 24 filled": what the percentage is made of. */
export const countText = ({ filled, missed, open }: TeamScore) => {
  const due = filled + missed;
  return due > 0 ? `${filled} of ${due} filled` : open > 0 ? `${open} still open` : 'Nothing due';
};

export const scoreText = ({ completionPct }: TeamScore) => (completionPct === null ? '–' : formatWholePct(completionPct));

export const headNames = ({ heads }: Pick<TeamPerformanceRow, 'heads'>) => heads.map((h) => h.name).join(', ');

/** The team's figures as a message to send to its head. */
export const teamMessage = (team: TeamPerformanceRow, { period, windows }: Pick<TeamPerformance, 'period' | 'windows'>) => {
  const line = (span: TeamSpan, score: TeamScore) =>
    `${spanLabel(span, period)} (${rangeText(windows[span])}): ${score.completionPct === null ? countText(score).toLowerCase() : `${scoreText(score)}, ${countText(score)}`}`;
  const people = team.people.map((p) => `${p.name}: week ${scoreText(p.week)}, month ${scoreText(p.month)}`);
  return [`${team.name}, checklist performance`, ...TEAM_SPANS.map((span) => line(span, team[span])), ...(people.length ? ['', ...people] : [])].join('\n');
};
