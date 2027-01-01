import { useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { useNavigate } from 'react-router';
import { cn } from '@/lib/utils';
import { InlineError } from '../../../components';
import { haptic } from '../../../lib/haptics';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { pctText, scoreTone } from '../../attention/attentionDisplay';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PHONE_ROW_CLASS } from '../../tasks/phone/phoneClasses';
import { PhoneListRow, PhoneListSkeleton } from '../../tasks/phone/PhoneListRow';
import { serializeTrail } from '../../scores/scoresDisplay';
import { PersonSheet } from './PersonSheet';
import { ScoreCell } from './ScoreCell';
import { useTeamScores, useTeamWeek, type TeamPeriod, type TeamRow, type TeamView } from './teamScores';
import { CARD_CLASS } from '@/components/card';

const PERIODS: { key: TeamPeriod; label: string }[] = [
  { key: 'day', label: 'Today' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
];
const MAX_ROWS = 10;

/** The day cells and the score keep these widths in the heading and in every row, so they line up. */
const DAYS_CLASS = 'flex shrink-0 gap-1.5 text-center [&>span]:flex [&>span]:w-9 [&>span]:items-center [&>span]:justify-center max-lg:hidden';
const SCORE_CLASS = 'w-14 shrink-0 text-center font-display';

const Figure = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col-reverse items-center gap-0.5 py-3 text-center">
    <dt className="t-meta text-text-muted">{label}</dt>
    <dd className="text-xl leading-tight font-display font-bold tabular-nums text-text">{value}</dd>
  </div>
);

interface TeamTodayProps {
  view: TeamView;
}

/** How the team is doing, the lowest score first. */
export const TeamToday = ({ view }: TeamTodayProps) => {
  const navigate = useNavigate();
  const isPhone = useIsPhone();
  const [period, setPeriod] = useState<TeamPeriod>('day');
  const [showAll, setShowAll] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const { rows, score, done, due, away, isPending, isError, updating, refetch } = useTeamScores(view, period);
  const week = useTeamWeek(view);
  const daysOf = useMemo(() => new Map(week.rows.map((r) => [r.id, r.scores.slice(0, -1)])), [week.rows]);
  const pastDays = week.days.slice(0, -1);
  const title = view === 'person' ? 'My team' : 'Teams';

  const open = (row: TeamRow) => {
    if (view === 'person') setOpenId(row.id);
    else void navigate(`/admin/scores?${new URLSearchParams({ view: 'person', trail: serializeTrail([{ id: row.id, kind: 'department', name: row.name }]) ?? '' }).toString()}`, { viewTransition: true });
  };

  return (
    <section aria-labelledby="my-team-heading" className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 pl-1">
        <h2 id="my-team-heading" className="t-meta font-display font-semibold text-text-secondary">{title}</h2>
        <div role="group" aria-label="Period" className="flex">
          {PERIODS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={period === key}
              onClick={() => { haptic('tap'); setPeriod(key); }}
              className="group flex min-h-11 cursor-pointer items-center outline-none [-webkit-tap-highlight-color:transparent] sm:pointer-fine:min-h-8"
            >
              <span className={cn('flex h-7 items-center rounded-full px-3 t-meta font-display font-semibold transition-colors duration-150 ease-out group-focus-visible:ring-2 group-focus-visible:ring-primary-500/40', period === key ? 'bg-primary-600 text-white' : 'font-medium text-text-muted group-hover:text-text')}>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {isError && <InlineError message="Couldn't load your team's scores." onRetry={() => void refetch()} />}
      {isPending && <PhoneListSkeleton label="Loading the team" rows={4} />}
      {!isPending && !isError && (
        <div aria-busy={updating} className={cn(CARD_CLASS, 'overflow-clip transition-opacity duration-200 ease-out', updating && 'opacity-60')}>
          <dl className="grid grid-cols-3 divide-x divide-border/50 border-b border-border/50">
            <Figure label={view === 'person' ? 'Team score' : 'Score'} value={pctText(score)} />
            <Figure label="Checklists done" value={due ? `${done} of ${due}` : '–'} />
            <Figure label="Away" value={String(away)} />
          </dl>
          {!isPhone && pastDays.length > 0 && rows.length > 0 && (
            <div aria-hidden="true" className="flex items-center justify-end gap-3 pt-2 pr-10 t-meta text-text-muted max-lg:hidden">
              <span className={DAYS_CLASS}>{pastDays.map((day) => <span key={day} className="tabular-nums">{Number(day.slice(8))}</span>)}</span>
              <span className={SCORE_CLASS}>{PERIODS.find((p) => p.key === period)?.label}</span>
            </div>
          )}
          <ul>
            {(showAll ? rows : rows.slice(0, MAX_ROWS)).map((row) => (
              <PhoneListRow
                key={row.id}
                id={row.id}
                title={row.name}
                avatar={<PhoneAvatar name={view === 'person' ? row.name : undefined} icon={Users} />}
                onOpen={() => open(row)}
                end={(
                  <>
                    {!isPhone && <span aria-hidden="true" className={DAYS_CLASS}>{pastDays.map((day, i) => <span key={day}><ScoreCell value={daysOf.get(row.id)?.[i] ?? null} /></span>)}</span>}
                    <span className={cn(SCORE_CLASS, 'text-base font-bold tabular-nums', scoreTone(row.score))}>{pctText(row.score)}</span>
                  </>
                )}
              >
                {row.line}
              </PhoneListRow>
            ))}
            {!rows.length && <li className="px-4 py-8 text-center text-sm text-text-muted">Scores show here once work is due.</li>}
            {!showAll && rows.length > MAX_ROWS && (
              <li className={PHONE_ROW_CLASS}>
                <button type="button" onClick={() => setShowAll(true)} className="min-h-11 w-full cursor-pointer border-t border-border/50 text-sm font-display font-semibold text-primary-600 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 dark:text-primary-300">See all {rows.length}</button>
              </li>
            )}
          </ul>
        </div>
      )}
      <PersonSheet personId={openId} score={rows.find((r) => r.id === openId)?.score ?? null} period={period} onClose={() => setOpenId(null)} />
    </section>
  );
};
