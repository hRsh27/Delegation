import { useMemo, useState, type ReactNode } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ADMIN_AREA_ROLES } from '../../../api/auth';
import { Button, InlineError, Modal, Skeleton } from '../../../components';
import { useAuth } from '../../../context/AuthContext';
import { dayFromKey, longDayText, weekdayText } from '../../../lib/dayText';
import { useHolidaysQuery } from '../../admin/holidays/hook';
import { shiftDay } from '../../admin/analytics/analyticsDisplay';
import { useOrgToday } from '../../checklist/useOrgToday';
import { FormChoices } from '../../workPage/form/FormFields';
import type { DayState } from '../streakDay';
import { StreakDaySheet } from '../StreakDaySheet';
import {
  GOAL_MAX, GOAL_MIN, GOAL_STEP, STREAK_KINDS, STREAK_LABEL,
  daysFor, summariseStreak, useStreakDays, useStreakGoal, useStreakKind, type StreakKind,
} from '../useStreak';
import { streakWeeks, type StreakCell } from './streakWeeks';

const HISTORY_ROLES = new Set(['ADMIN', 'PC', 'MANAGER', 'SENIOR']);
const WEEK_DAYS = 7;

const STATE_WORD: Record<StreakCell['state'], string> = { met: 'goal met', missed: 'goal missed', open: 'still going', none: 'nothing due', future: 'not yet' };

const CELL_LOOK: Record<StreakCell['state'], string> = {
  met: 'bg-success-strong text-white',
  missed: 'bg-alert text-white',
  open: 'bg-surface-hover text-text-muted',
  none: 'bg-surface-hover text-text-muted',
  future: 'bg-surface-hover text-text-muted',
};
const TODAY_RING = 'border-2 border-primary-600 bg-surface text-primary-600 dark:border-primary-300 dark:text-primary-300';

const dayCount = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

const useStreak = () => {
  const today = useOrgToday();
  const { days: all, pending, failed, retry } = useStreakDays();
  const { goal, setGoal } = useStreakGoal();
  const { kind: savedKind, setKind } = useStreakKind();
  const thisYear = useHolidaysQuery(Number(today.slice(0, 4)));
  const lastYear = useHolidaysQuery(Number(shiftDay(today, -28).slice(0, 4)));

  const kinds = useMemo(() => STREAK_KINDS.filter((k) => all.some((d) => d.values[k] !== null)), [all]);
  const kind = kinds.includes(savedKind) ? savedKind : 'all';
  const days = useMemo(() => daysFor(all, kind), [all, kind]);
  const holidays = useMemo(
    () => new Set([...(lastYear.data ?? []), ...(thisYear.data ?? [])].filter((h) => !h.openDepartmentIds.length).map((h) => h.date)),
    [lastYear.data, thisYear.data],
  );
  const cells = useMemo(() => streakWeeks({ days, goal, today, holidays }), [days, goal, today, holidays]);
  return { today, days, cells, goal, setGoal, kinds, kind, setKind, ...summariseStreak(days, goal), pending: pending && !all.length, failed, retry, hasData: kinds.length > 0 };
};
type Streak = ReturnType<typeof useStreak>;

const WeekGrid = ({ cells, onOpen }: { cells: readonly StreakCell[]; onOpen: (index: number) => void }) => (
  <div className="flex flex-col gap-1.5">
    <div aria-hidden="true" className="grid grid-cols-7 gap-1.5 text-center t-meta font-display font-medium text-text-muted">
      {cells.slice(0, WEEK_DAYS).map(({ date }) => <span key={date}>{weekdayText(dayFromKey(date))}</span>)}
    </div>
    <ol aria-label="The last four weeks" className="grid grid-cols-7 gap-1.5">
      {cells.map(({ date, isToday, state, note, index }) => (
        <li key={date}>
          <button
            type="button"
            disabled={index < 0}
            aria-label={`${longDayText(dayFromKey(date))}${isToday ? ', today' : ''}: ${STATE_WORD[state]}${note.endsWith('%') ? `, ${note}` : ''}`}
            onClick={() => onOpen(index)}
            className={cn(
              'flex h-11 w-full cursor-pointer flex-col items-center justify-center rounded-lg t-meta leading-tight tabular-nums outline-none transition-[filter,scale] duration-150 ease-out active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-default pointer-fine:enabled:hover:brightness-110',
              isToday ? TODAY_RING : CELL_LOOK[state],
            )}
          >
            <span className="text-sm leading-tight font-display font-semibold">{Number(date.slice(8))}</span>
            {note && <span className="max-w-full truncate">{note}</span>}
          </button>
        </li>
      ))}
    </ol>
  </div>
);

const GoalButton = ({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
    className="flex size-11 cursor-pointer items-center justify-center rounded-full text-text outline-none transition-colors duration-150 ease-out active:bg-surface-hover pointer-fine:hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-40"
  >
    {children}
  </button>
);

/** Four weeks day by day, which work counts, and the daily goal. */
const StreakWeeks = ({ streak, onOpen }: { streak: Streak; onOpen: (index: number) => void }) => {
  const { cells, goal, setGoal, kinds, kind, setKind } = streak;
  return (
    <div className="flex flex-col gap-4">
      <WeekGrid cells={cells} onOpen={onOpen} />
      {/* With one kind of work, counting all of it is the same. */}
      {kinds.length > 2 && <FormChoices<StreakKind> label="Count" options={kinds.map((value) => ({ value, label: STREAK_LABEL[value] }))} value={kind} onPick={setKind} />}
      <div role="group" aria-label="Daily goal" className="flex items-center justify-between">
        <span className="text-base text-text sm:text-sm">Daily goal</span>
        <span className="-mr-3 flex items-center">
          <GoalButton label={`Lower the goal to ${goal - GOAL_STEP}%`} disabled={goal <= GOAL_MIN} onClick={() => setGoal(goal - GOAL_STEP)}><Minus size={16} aria-hidden="true" /></GoalButton>
          <span aria-live="polite" className="w-12 text-center text-base font-display font-semibold tabular-nums text-text">{goal}%</span>
          <GoalButton label={`Raise the goal to ${goal + GOAL_STEP}%`} disabled={goal >= GOAL_MAX} onClick={() => setGoal(goal + GOAL_STEP)}><Plus size={16} aria-hidden="true" /></GoalButton>
        </span>
      </div>
    </div>
  );
};

const CIRCLE_LOOK: Record<DayState, { className: string; icon?: typeof Check }> = {
  met: { className: 'bg-success-strong text-white', icon: Check },
  missed: { className: 'bg-alert text-white', icon: X },
  open: { className: 'bg-surface-hover text-text-muted' },
  none: { className: 'bg-surface-hover text-text-muted' },
};

/** The last seven days, today last. */
const WeekCircles = ({ cells }: { cells: readonly StreakCell[] }) => (
  <ol aria-label="The last seven days" className="grid grid-cols-7 text-center">
    {cells.map(({ date, isToday, state }) => {
      const look = CIRCLE_LOOK[state === 'future' ? 'none' : state];
      const Icon = look.icon;
      return (
        <li key={date} className="flex flex-col items-center gap-1.5">
          <span className="t-meta font-display text-text-muted">{weekdayText(dayFromKey(date))}</span>
          <span className={cn('flex size-8 items-center justify-center rounded-full text-sm font-display font-semibold tabular-nums', isToday ? TODAY_RING : look.className)}>
            {isToday ? Number(date.slice(8)) : Icon ? <Icon size={16} aria-hidden="true" /> : '–'}
            <span className="sr-only">{isToday ? ', today' : STATE_WORD[state]}</span>
          </span>
        </li>
      );
    })}
  </ol>
);

const StreakFigure = ({ streak, withBest = false }: { streak: Streak; withBest?: boolean }) => (
  <p className="flex flex-wrap items-baseline gap-x-2">
    <b className="text-2xl leading-tight font-display font-bold tabular-nums text-text">{dayCount(streak.current)}</b>
    <span className="text-sm text-text-muted">at {streak.goal}% or more{withBest && ` · best ${dayCount(streak.best)}`}</span>
  </p>
);

interface StreakSectionProps {
  /** Shows all four weeks on the page, where there is room. Otherwise they open in a popup. */
  full: boolean;
}

/** Days in a row this person reached their daily goal. */
export const StreakSection = ({ full }: StreakSectionProps) => {
  const { user } = useAuth();
  const streak = useStreak();
  const [weeksOpen, setWeeksOpen] = useState(false);
  const [dayIndex, setDayIndex] = useState<number | null>(null);
  const { cells, today, pending, failed, hasData } = streak;
  const ready = !pending && !failed && hasData;
  const end = cells.findIndex((c) => c.isToday) + 1;

  return (
    <section aria-labelledby="streak-heading" className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 px-1 t-meta font-display font-semibold">
        <h2 id="streak-heading" className="text-text-secondary">{full ? 'Your streak, last 4 weeks' : 'Your streak'}</h2>
        {!full && ready && (
          <button type="button" onClick={() => setWeeksOpen(true)} className="-my-3 flex min-h-11 cursor-pointer items-center rounded-lg text-primary-600 outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:text-primary-300">See 4 weeks</button>
        )}
      </div>
      {pending && <Skeleton className={cn('rounded-2xl', full ? 'h-96' : 'h-32')} />}
      {failed && <InlineError message="Couldn't load your streak." onRetry={streak.retry} />}
      {!pending && !failed && (
        <div className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
          {!hasData && <p className="text-sm text-text-muted">Your streak starts with your first finished work.</p>}
          {hasData && <StreakFigure streak={streak} withBest={full} />}
          {hasData && (full ? <StreakWeeks streak={streak} onOpen={setDayIndex} /> : <WeekCircles cells={cells.slice(end - WEEK_DAYS, end)} />)}
        </div>
      )}
      <Modal
        open={weeksOpen}
        onClose={() => setWeeksOpen(false)}
        title={`${dayCount(streak.current)} at ${streak.goal}% or more`}
        description={`Best so far: ${dayCount(streak.best)}.`}
        closeButtonClassName="max-sm:sr-only max-sm:focus-visible:not-sr-only"
        headerClassName="border-b-0 pb-2"
        bodyClassName="pt-1"
        footerClassName="border-t-0 max-sm:hidden"
        footer={<Button onClick={() => setWeeksOpen(false)} className="font-display">Done</Button>}
      >
        <StreakWeeks streak={streak} onOpen={setDayIndex} />
      </Modal>
      {dayIndex !== null && user && (
        <StreakDaySheet
          days={streak.days}
          index={dayIndex}
          goal={streak.goal}
          kind={streak.kind}
          userId={user.id}
          today={today}
          canSeeHistory={HISTORY_ROLES.has(user.role)}
          canSeeMissed={ADMIN_AREA_ROLES.includes(user.role)}
          onIndexChange={setDayIndex}
          onClose={() => setDayIndex(null)}
        />
      )}
    </section>
  );
};
