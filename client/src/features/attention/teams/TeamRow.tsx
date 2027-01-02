import { memo, type CSSProperties } from 'react';
import { ChevronDown, ChevronRight, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Collapse } from '../../../components';
import type { TeamMember, TeamPerformance, TeamPerformanceRow, TeamPeriod, TeamScore } from '../../../api/exceptions';
import { useGrowingCount } from '../../../lib/useGrowingCount';
import { useKeptOnBack } from '../../../lib/useKeptOnBack';
import { copyText } from '../../admin/users/passwordTools';
import { LevelAvatar } from '../AttentionParts';
import { StatusRing } from '../rings/StatusRing';
import { SCORES_CLASS, SCORE_CLASS, TEAM_ROW_CLASS } from './teamLayout';
import { TEAM_SPANS, countText, headNames, ringOf, scoreText, spanLabel, teamMessage, type TeamSpan } from './teamView';

/** Rows past these are out of sight as the panel opens, so they come in at once. */
const ROWS_IN = 10;
const ROW_BUTTON = 'cursor-pointer text-left outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40';

const Scores = ({ row, period }: { row: Record<TeamSpan, TeamScore>; period: TeamPeriod }) => (
  <span className={SCORES_CLASS}>
    {TEAM_SPANS.map((span) => {
      const score = row[span];
      return (
        <span key={span} className={SCORE_CLASS} title={`${spanLabel(span, period)}: ${countText(score)}`}>
          <StatusRing ring={ringOf(score)} score={score.completionPct} />
          <span className="min-w-0 whitespace-nowrap t-meta tabular-nums text-text-muted max-sm:hidden" aria-hidden="true">{countText(score)}</span>
          <span className="sr-only">{`${spanLabel(span, period)}: ${scoreText(score)}, ${countText(score)}`}</span>
        </span>
      );
    })}
  </span>
);

/** A batch at a time, so a large team opens without a stutter. */
const TeamPeople = ({ people, period, onOpenPerson }: { people: readonly TeamMember[]; period: TeamPeriod; onOpenPerson: (userId: string) => void }) => {
  const { count, hasMore, endRef } = useGrowingCount(people.length, period, 12);
  return (
    <>
      <ul className="flex flex-col">
        {people.slice(0, count).map((p) => (
          <li key={p.userId} className="min-w-0 [contain-intrinsic-size:auto_4.25rem] [content-visibility:auto]">
            <button type="button" onClick={() => onOpenPerson(p.userId)} className={cn(TEAM_ROW_CLASS, ROW_BUTTON, 'hover:bg-surface-hover')}>
              <span className="hidden sm:contents"><LevelAvatar name={p.name} src={p.avatarUrl} level={null} size="sm" /></span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="line-clamp-2 break-words leading-snug t-card font-display font-semibold text-text">{p.name}</span>
                {p.isHead && <span className="t-meta text-text-muted">Department head</span>}
              </span>
              <Scores row={p} period={period} />
              <ChevronRight className="size-4 shrink-0 text-text-light" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {hasMore && <div ref={endRef} aria-hidden="true" />}
    </>
  );
};

interface TeamRowProps {
  team: TeamPerformanceRow;
  index: number;
  info: Pick<TeamPerformance, 'period' | 'windows'>;
  onOpenPerson: (userId: string) => void;
}

/**
 * One department: its head, its week and its month. It opens to the same two figures for each of its people. Several can
 * stay open to compare, and none closes above the one being opened, which would pull it away from under the pointer.
 */
export const TeamRow = memo(function TeamRow({ team, index, info, onOpenPerson }: TeamRowProps) {
  const [open, setOpen] = useKeptOnBack(`team-${team.id}`, false);
  const [head] = team.heads;
  const panelId = `team-${team.id}`;
  const comesIn = index < ROWS_IN;
  return (
    <li className={cn(comesIn && 'row-in')} style={comesIn ? ({ '--row': index } as CSSProperties) : undefined}>
      <button type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((was) => !was)} className={cn(TEAM_ROW_CLASS, ROW_BUTTON, 'hover:bg-surface-hover/50')}>
        <span className="hidden sm:contents"><LevelAvatar name={head?.name ?? team.name} src={head?.avatarUrl ?? null} level={null} size="sm" /></span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="line-clamp-2 break-words leading-snug t-card font-display font-bold text-text">{team.name}</span>
          <span className="line-clamp-2 t-meta text-text-muted">{head ? <><span className="max-sm:hidden">Head: </span>{headNames(team)}</> : 'No head set'}</span>
        </span>
        <Scores row={team} period={info.period} />
        <ChevronDown className={cn('size-4 shrink-0 text-text-muted transition-transform duration-150', open && 'rotate-180')} aria-hidden="true" />
      </button>
      <Collapse open={open} lazy id={panelId}>
        <div className="flex flex-col border-t border-border/60 bg-surface-hover/40 pb-2">
          <div className="flex items-center justify-between gap-3 pl-3 pr-1 sm:pl-4 sm:pr-2">
            <h3 className="t-meta font-display font-semibold text-text-secondary">{team.people.length === 1 ? '1 person' : `${team.people.length} people, lowest month first`}</h3>
            <Button type="button" variant="ghost" size="sm" className="shrink-0 pointer-coarse:h-11" onClick={() => void copyText(teamMessage(team, info), 'Message')} aria-label={`Copy a message with the figures of ${team.name}`}>
              <Copy aria-hidden="true" />
              Copy message
            </Button>
          </div>
          <TeamPeople people={team.people} period={info.period} onOpenPerson={onOpenPerson} />
        </div>
      </Collapse>
    </li>
  );
});
