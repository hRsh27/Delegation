import { lazy, Suspense, useMemo, useRef, useState, type TouchEvent } from 'react';
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { cn } from '@/lib/utils';
import { Button, Fab, FormChunkFallback, NoticeBanner } from '../../components';
import { dayFromKey, dayText, keyFromDay } from '../../lib/dayText';
import { useIsPhone } from '../../lib/useMediaQuery';
import { useSharedNow } from '../../lib/useSharedNow';
import { PHONE_ICON_BUTTON_CLASS } from '../tasks/phone/phoneClasses';
import { PhoneEmpty } from '../tasks/phone/PhoneEmpty';
import { PhoneListSkeleton } from '../tasks/phone/PhoneListRow';
import { SplitView, WorkPage } from '../workPage/WorkPage';
import { WorkToolbar } from '../workPage/WorkToolbar';
import { CalendarDayList } from './CalendarDayList';
import { CalendarFilters } from './CalendarFilters';
import { CalendarGrid } from './CalendarGrid';
import { CalendarMonthPicker } from './CalendarMonthPicker';
import { CALENDAR_CREATE_OPTIONS, CALENDAR_KIND, buildMonthGrid, defaultDueFor, showingText, type CalendarCreateKind, type CalendarKind } from './calendarDisplay';
import { groupByDay, useCalendarItems } from './useCalendarItems';

const TaskForm = lazy(() => import('../tasks/TaskForm').then((m) => ({ default: m.TaskForm })));
const TicketForm = lazy(() => import('../tickets/TicketForm').then((m) => ({ default: m.TicketForm })));
const TodoFormModal = lazy(() => import('../todo/TodoFormModal').then((m) => ({ default: m.TodoFormModal })));

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
const NEXT_SHOWN = 5;
const SWIPE_PX = 60;

const ARROW_CLASS = cn(PHONE_ICON_BUTTON_CLASS, 'max-sm:w-9 sm:size-9 sm:rounded-lg sm:border sm:border-border sm:hover:border-border-hover sm:hover:bg-surface-hover sm:pointer-coarse:size-11');

export const CalendarPage = () => {
  const isPhone = useIsPhone();
  const now = useSharedNow();
  const today = keyFromDay(new Date(now));
  const [params] = useSearchParams();

  const [selectedDay, setSelectedDay] = useState(() => {
    const asked = params.get('day');
    return dayFromKey(asked && DAY_KEY.test(asked) ? asked : today);
  });
  const [cursor, setCursor] = useState({ year: selectedDay.getFullYear(), month: selectedDay.getMonth() });
  const [hidden, setHidden] = useState<ReadonlySet<CalendarKind>>(new Set());
  const [creating, setCreating] = useState<CalendarCreateKind | null>(null);

  const grid = useMemo(() => buildMonthGrid(cursor.year, cursor.month), [cursor]);
  const { items, isPending, isError } = useCalendarItems(grid[0], grid[grid.length - 1], now);
  const itemsByDay = useMemo(() => groupByDay(items, hidden), [items, hidden]);

  const selected = keyFromDay(selectedDay);
  const dayItems = itemsByDay.get(selected) ?? [];
  const dayTitle = `${selected === today ? 'Today, ' : ''}${dayText(selectedDay)}`;
  const nextDays = [...itemsByDay].filter(([key]) => key > today && key !== selected);
  const nextItems = nextDays.flatMap(([, list]) => list).slice(0, NEXT_SHOWN);

  const selectDay = (day: Date) => {
    setSelectedDay(day);
    setCursor({ year: day.getFullYear(), month: day.getMonth() });
  };
  const showMonth = (year: number, month: number) => {
    const first = new Date(year, month, 1);
    const current = new Date(now);
    selectDay(current.getFullYear() === first.getFullYear() && current.getMonth() === first.getMonth() ? current : first);
  };
  const step = (by: number) => showMonth(cursor.year, cursor.month + by);
  const goToToday = () => selectDay(new Date());

  const toggleKind = (kind: CalendarKind) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (!next.delete(kind)) next.add(kind);
      return next;
    });

  const swipe = useRef<{ x: number; y: number } | null>(null);
  const startSwipe = (e: TouchEvent) => { swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const endSwipe = (e: TouchEvent) => {
    if (!swipe.current) return;
    const dx = e.changedTouches[0].clientX - swipe.current.x;
    const dy = e.changedTouches[0].clientY - swipe.current.y;
    swipe.current = null;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  };

  const addActions = CALENDAR_CREATE_OPTIONS.map(({ kind, title, hint }) => ({ key: kind, label: title, hint, icon: CALENDAR_KIND[kind].icon, tone: CALENDAR_KIND[kind].tone, onClick: () => setCreating(kind) }));
  const closeForm = () => setCreating(null);
  const due = defaultDueFor(selectedDay, now);

  const arrows = (
    <div className="flex sm:gap-2">
      <button type="button" aria-label="Previous month" onClick={() => step(-1)} className={ARROW_CLASS}><ChevronLeft size={18} aria-hidden="true" /></button>
      <button type="button" aria-label="Next month" onClick={() => step(1)} className={ARROW_CLASS}><ChevronRight size={18} aria-hidden="true" /></button>
    </div>
  );
  const todayButton = <Button variant="outline" size="sm" onClick={goToToday} className="shrink-0 font-display max-sm:h-8 max-sm:rounded-full max-sm:px-3.5 max-sm:after:absolute max-sm:after:-inset-y-1.5 max-sm:after:inset-x-0 max-sm:relative">Today</Button>;
  const filters = <CalendarFilters hidden={hidden} onToggle={toggleKind} />;

  return (
    <WorkPage title="Calendar">
      <WorkToolbar
        lead={(
          <div className="flex min-w-0 items-center gap-2">
            <CalendarMonthPicker year={cursor.year} month={cursor.month} onPick={showMonth} onToday={goToToday} />
            {!isPhone && <>{arrows}{todayButton}</>}
          </div>
        )}
        actions={isPhone ? <div className="-mr-2 flex items-center">{todayButton}{filters}{arrows}</div> : filters}
        primary={{ label: 'Add', menu: addActions }}
      />

      {isError && (
        <NoticeBanner tone="danger" icon={AlertTriangle}>
          Some of your work didn&rsquo;t load, so the days below may not show everything.
        </NoticeBanner>
      )}

      <SplitView
        sideWidth="narrow"
        side={(
          <>
            {hidden.size > 0 && (
              <div className="flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-surface pl-3 text-sm text-text">
                <span>{showingText(hidden)}</span>
                <button type="button" onClick={() => setHidden(new Set())} className="min-h-11 cursor-pointer rounded-lg px-3 font-display font-semibold text-primary-600 outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:text-primary-300">Show all</button>
              </div>
            )}
            {isPending ? (
              <PhoneListSkeleton label="Loading the day" rows={3} />
            ) : dayItems.length > 0 ? (
              <CalendarDayList title={dayTitle} items={dayItems} />
            ) : (
              <section aria-label={dayTitle} className="flex flex-col gap-1.5">
                <h2 className="px-1 t-meta font-display font-semibold text-text-secondary">{dayTitle}</h2>
                <div className="rounded-2xl sm:bg-surface [&>div]:min-h-60">
                  <PhoneEmpty icon={Check} tone="done" title="Nothing on this day" text={isPhone ? 'Tap + to add something.' : 'Use Add to put something here.'} />
                </div>
              </section>
            )}
            {!isPhone && nextItems.length > 0 && <CalendarDayList title="Coming next" items={nextItems} showDay />}
            {isPhone && selected === today && nextDays.slice(0, NEXT_SHOWN).map(([key, list]) => <CalendarDayList key={key} title={dayText(dayFromKey(key))} items={list} />)}
          </>
        )}
      >
        <div className="touch-pan-y" onTouchStart={startSwipe} onTouchEnd={endSwipe}>
          <CalendarGrid days={grid} month={cursor.month} today={today} selected={selected} itemsByDay={itemsByDay} onSelect={selectDay} />
        </div>
      </SplitView>

      <Fab icon={Plus} aria-label="Add to the calendar" sheetTitle={`Add on ${dayText(selectedDay)}`} actions={addActions.map(({ hint, ...action }) => ({ ...action, description: hint }))} />

      <Suspense fallback={<FormChunkFallback />}>
        {creating === 'delegation' && <TaskForm onClose={closeForm} defaultDueDate={due} />}
        {creating === 'ticket' && <TicketForm onClose={closeForm} defaultDueDate={due} />}
        {creating === 'todo' && <TodoFormModal onClose={closeForm} defaultDueDate={due} />}
      </Suspense>
    </WorkPage>
  );
};
