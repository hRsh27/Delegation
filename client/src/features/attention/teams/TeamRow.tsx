import { memo } from 'react';
import { ChevronDown, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Collapse } from '../../../components';
import type { TeamMember, TeamPerformance, TeamPerformanceRow, TeamPeriod, TeamScore } from '../../../api/exceptions';
import { useGrowingCount } from '../../../lib/useGrowingCount';
import { copyText } from '../../admin/users/passwordTools';
import { LevelAvatar } from '../AttentionParts';
import { StatusRing } from '../rings/StatusRing';
import { TEAM_SPANS, countText, headNames, ringOf, scoreText, spanLabel, teamMessage, type TeamSpan } from './teamView';

const WORD: Record<TeamSpan, string> = { week: 'Week', month: 'Month' };

const Score = ({ span, score, title }: { span: TeamSpan; score: TeamScore; title: string }) => (
  <span className="flex shrink-0 items-center gap-2" title={`${title}: ${countText(score)}`}>
    <span className="flex flex-col items-center gap-1">
      <StatusRing ring={ringOf(score)} value={scoreText(score)} />
      <span className="t-meta text-text-muted sm:hidden">{WORD[span]}</span>
    </span>
    <span className="hidden w-30 flex-col whitespace-nowrap t-meta sm:flex">
      <span className="font-display font-semibold text-text">{title}</span>
      <span className="tabular-nums text-text-muted">{countText(score)}</span>
    </span>
    <span className="sr-only">{`${title}: ${scoreText(score)}, ${countText(score)}`}</span>
  </span>
);

const Scores = ({ row, period }: { row: Record<TeamSpan, TeamScore>; period: TeamPeriod }) => (
  <span className="flex shrink-0 items-center gap-3 sm:gap-4">
    {TEAM_SPANS.map((span) => <Score key={span} span={span} score={row[span]} title={spanLabel(span, period)} />)}
  </span>
);

/** A batch at a time, so a large team opens without a stutter. */
const TeamPeople = ({ people, period, onOpenPerson }: { people: readonly TeamMember[]; period: TeamPeriod; onOpenPerson: (userId: string) => void }) => {
  const { count, hasMore, endRef } = useGrowingCount(people.length, period, 12);
  return (
    <>
      <ul className="grid grid-cols-1 gap-x-4 2xl:grid-cols-2">
        {people.slice(0, count).map((p) => (
          <li key={p.userId} className="min-w-0 [contain-intrinsic-size:auto_5rem] [content-visibility:auto]">
            <button
              type="button"
              onClick={() => onOpenPerson(p.userId)}
              className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-2 text-left outline-none transition-colors duration-150 hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40"
            >
              <span className="hidden sm:contents"><LevelAvatar name={p.name} src={p.avatarUrl} level={null} size="sm" /></span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="line-clamp-2 break-words leading-snug t-card font-display font-semibold text-text">{p.name}</span>
                {p.isHead && <span className="t-meta text-text-muted">Department head</span>}
              </span>
              <Scores row={p} period={period} />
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
  info: Pick<TeamPerformance, 'period' | 'windows'>;
  open: boolean;
  onToggle: (id: string) => void;
  onOpenPerson: (userId: string) => void;
}

/** One department: its head, its week and its month. It opens to the same two figures for each of its people. */
export const TeamRow = memo(function TeamRow({ team, info, open, onToggle, onOpenPerson }: TeamRowProps) {
  const [head] = team.heads;
  const panelId = `team-${team.id}`;
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => onToggle(team.id)}
        className="flex w-full cursor-pointer items-center gap-3 px-3 py-3 text-left outline-none transition-colors duration-150 hover:bg-surface-hover/50 focus-visible:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 sm:px-4"
      >
        <span className="hidden sm:contents"><LevelAvatar name={head?.name ?? team.name} src={head?.avatarUrl ?? null} level={null} size="sm" /></span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="line-clamp-2 break-words leading-snug t-card font-display font-bold text-text">{team.name}</span>
          <span className="line-clamp-2 t-meta text-text-muted">{head ? `Head: ${headNames(team)}` : 'No head set'}</span>
        </span>
        <Scores row={team} period={info.period} />
        <ChevronDown className={cn('size-4 shrink-0 text-text-muted transition-transform duration-150', open && 'rotate-180')} aria-hidden="true" />
      </button>
      <Collapse open={open} lazy id={panelId}>
        <div className="flex flex-col gap-1 border-t border-border/60 bg-surface-hover/40 px-1 py-2 sm:px-2">
          <div className="flex items-center justify-between gap-3 px-2">
            <h3 className="t-meta font-display font-semibold text-text-secondary">{team.people.length === 1 ? '1 person' : `${team.people.length} people`}, lowest month first</h3>
            <Button type="button" variant="ghost" size="sm" className="h-11 shrink-0 sm:h-9" onClick={() => void copyText(teamMessage(team, info), 'Message')} aria-label={`Copy a message with the figures of ${team.name}`}>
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
