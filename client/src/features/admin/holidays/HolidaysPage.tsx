import { useMemo, useState } from 'react';
import { CalendarOff, CalendarPlus, ChevronLeft, ChevronRight, Flag } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button, Fab, InlineError, useConfirm } from '../../../components';
import type { ExtraWorkingDay } from '../../../api/extraWorkingDays';
import type { Holiday } from '../../../api/holidays';
import { DEFAULT_HALF_DAY_TIME, halfText, isHalfDay } from '../../../lib/dayPart';
import { dayFromKey, dayText } from '../../../lib/dayText';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { useOrgToday } from '../../checklist/useOrgToday';
import { departmentPickNames } from '../../departments/departmentPicks';
import { PHONE_ICON_BUTTON_CLASS } from '../../tasks/phone/phoneClasses';
import { PhoneEmpty } from '../../tasks/phone/PhoneEmpty';
import { PhoneListRow, PhoneListSection, PhoneListSkeleton } from '../../tasks/phone/PhoneListRow';
import { useLeaveRulesQuery } from '../../leave/hook';
import { useDepartmentsQuery } from '../../tickets/hook';
import { DateTile, useDetailBeside } from '../../workPage/RecordDetail';
import type { PageTabsProps } from '../../workPage/UnderlineTabs';
import { useOpenRecord } from '../../workPage/useOpenRecord';
import { SplitView, WorkPage } from '../../workPage/WorkPage';
import { WorkToolbar } from '../../workPage/WorkToolbar';
import { ExtraWorkingDayForm } from './ExtraWorkingDayForm';
import { ExtraDayDetail, HolidayDetail } from './HolidayDetail';
import { HolidayForm } from './HolidayForm';
import { previewHolidayClears, useCreateHolidaysMutation, useDeleteExtraWorkingDayMutation, useDeleteHolidayMutation, useExtraWorkingDaysQuery, useHolidaysQuery } from './hook';
import { countdownText, daysUntil, holidayClearsText } from './holidayDates';
import { useExtraDayPeople } from './useExtraDayPeople';
import { CARD_CLASS } from '@/components/card';

const FIXED_NATIONAL = [
  { month: '01', day: '26', name: 'Republic Day' },
  { month: '08', day: '15', name: 'Independence Day' },
  { month: '10', day: '02', name: 'Gandhi Jayanti' },
];
const WEEKDAY = new Intl.DateTimeFormat(undefined, { weekday: 'long' });
const FIRST_YEAR = 2000;
const LAST_YEAR = 2100;
const NO_HOLIDAYS: Holiday[] = [];
const NO_EXTRA: ExtraWorkingDay[] = [];

const byDate = (a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date);

interface YearStepperProps {
  year: number;
  summary?: string;
  onChange: (year: number) => void;
}

const YearStepper = ({ year, summary, onChange }: YearStepperProps) => (
  <div className={cn(CARD_CLASS, 'flex items-center justify-between px-1 sm:h-9 sm:rounded-lg sm:border sm:border-border sm:px-0 sm:pointer-coarse:h-11')}>
    <button type="button" aria-label="Previous year" disabled={year <= FIRST_YEAR} onClick={() => onChange(year - 1)} className={cn(PHONE_ICON_BUTTON_CLASS, 'sm:size-9')}><ChevronLeft size={18} aria-hidden="true" /></button>
    <span aria-live="polite" className="text-sm text-text-muted">
      <b className="font-display font-semibold tabular-nums text-text">{year}</b>{summary && ` · ${summary}`}
    </span>
    <button type="button" aria-label="Next year" disabled={year >= LAST_YEAR} onClick={() => onChange(year + 1)} className={cn(PHONE_ICON_BUTTON_CLASS, 'sm:size-9')}><ChevronRight size={18} aria-hidden="true" /></button>
  </div>
);

interface HolidaysPageProps {
  scope: PageTabsProps<'leave' | 'holidays'>;
  /** Admin and PC add, change and remove, and set extra working days. */
  canManage: boolean;
}

export const HolidaysPage = ({ scope, canManage }: HolidaysPageProps) => {
  const confirm = useConfirm();
  const isPhone = useIsPhone();
  const beside = useDetailBeside();
  const today = useOrgToday();
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<Holiday | 'holiday' | 'extra' | null>(null);

  const { data: holidays = NO_HOLIDAYS, isPending, isError, isFetching, refetch } = useHolidaysQuery(year);
  const { data: extraDays = NO_EXTRA } = useExtraWorkingDaysQuery(year, canManage);
  const { data: rules } = useLeaveRulesQuery();
  const { data: departments = [] } = useDepartmentsQuery();
  const { mutate: createMany } = useCreateHolidaysMutation();
  const { mutate: removeHoliday } = useDeleteHolidayMutation();
  const { mutate: removeExtra } = useDeleteExtraWorkingDayMutation();
  const peopleOf = useExtraDayPeople();

  const { nameByDate, coming, past, usualDepartmentIds } = useMemo(() => {
    const sorted = [...holidays].sort(byDate);
    return {
      nameByDate: new Map(sorted.map((h) => [h.date, h.name])),
      coming: sorted.filter((h) => h.date >= today),
      past: sorted.filter((h) => h.date < today).reverse(),
      usualDepartmentIds: sorted.findLast((h) => h.openDepartmentIds.length > 0)?.openDepartmentIds ?? [],
    };
  }, [holidays, today]);
  const taken = useMemo(() => new Set(nameByDate.keys()), [nameByDate]);

  const needle = search.trim().toLowerCase();
  const matches = (name: string) => !needle || name.toLowerCase().includes(needle);
  const groups = [
    { title: 'Coming up', list: coming.filter((h) => matches(h.name)) },
    { title: 'Past', list: past.filter((h) => matches(h.name)) },
  ].filter((g) => g.list.length > 0);
  const extra = [...extraDays].sort(byDate).filter((d) => matches(d.reason));
  const nextId = coming.at(0)?.id;

  const { record, selectedId, open, close } = useOpenRecord<Holiday | ExtraWorkingDay>([...groups.flatMap((g) => g.list), ...extra]);
  const openHoliday = record && 'name' in record ? record : undefined;
  const openExtra = record && 'reason' in record ? record : undefined;

  const teamsOf = (h: Holiday) => (h.openDepartmentIds.length ? departmentPickNames(h.openDepartmentIds, departments).join(', ') || 'Some teams' : '');
  const holidayLine = (h: Holiday) => {
    const isPast = h.date < today;
    const teams = teamsOf(h);
    return [
      WEEKDAY.format(dayFromKey(h.date)),
      isHalfDay(h.dayPart) && `Half day, ${halfText(h.dayPart)} off`,
      teams ? `${teams} ${isPast ? 'worked' : h.openDepartmentIds.length === 1 ? 'works' : 'work'}` : `Everyone ${isPast ? 'was' : 'is'} off`,
      h.id === nextId && countdownText(daysUntil(h.date, today)),
    ].filter(Boolean).join(' · ');
  };
  const summary = [`${holidays.length} ${holidays.length === 1 ? 'holiday' : 'holidays'}`, coming.length > 0 && `${coming.length} left`].filter(Boolean).join(', ');

  const addNational = async () => {
    const batch = FIXED_NATIONAL.map((h) => ({ date: `${year}-${h.month}-${h.day}`, name: h.name, dayPart: 'FULL' as const, openDepartmentIds: [] }));
    const started = batch.map((h) => h.date).filter((d) => d <= today && !taken.has(d));
    try {
      const clears = holidayClearsText(await previewHolidayClears(started, 'FULL', []));
      const ok = await confirm({
        title: `Add the national holidays for ${year}?`,
        description: ['26 January, 15 August and 2 October.', clears].filter(Boolean).join(' '),
        confirmLabel: 'Add holidays',
        variant: clears ? 'danger' : 'default',
      });
      if (ok) createMany(batch);
    } catch {
      toast.error("Couldn't check those dates. Try again.");
    }
  };

  const askRemoveHoliday = async (h: Holiday) => {
    const day = dayText(dayFromKey(h.date));
    const description = h.date < today
      ? `${day} is in the past, so it only comes off the list. Past days are not filled in again.`
      : `${day} becomes a normal working day, and checklists will be made for everyone.`;
    if (await confirm({ title: `Remove ${h.name}?`, description, confirmLabel: 'Remove', cancelLabel: 'Keep it', variant: 'danger' })) removeHoliday(h.id, { onSuccess: close });
  };

  const askRemoveExtra = async (d: ExtraWorkingDay) => {
    const day = dayText(dayFromKey(d.date));
    const description = d.date >= today
      ? `${day} becomes a normal day off again. Checklists nobody started are taken off people's lists.`
      : `${day} is in the past, so it only comes off the list.`;
    if (await confirm({ title: 'Remove this extra working day?', description, confirmLabel: 'Remove', cancelLabel: 'Keep it', variant: 'danger' })) removeExtra(d.id, { onSuccess: close });
  };

  const addActions = [
    { key: 'holiday', label: 'Holiday', hint: 'A day off for everyone, or for most teams', icon: CalendarOff, tone: 'bg-primary-600', onClick: () => setForm('holiday') },
    { key: 'extra', label: 'Extra working day', hint: 'A Sunday or holiday when people work', icon: CalendarPlus, tone: 'bg-success-strong', onClick: () => setForm('extra') },
    { key: 'national', label: `National holidays ${year}`, hint: 'Adds 26 January, 15 August and 2 October', icon: Flag, tone: 'bg-gold-deep', onClick: () => void addNational() },
  ];

  const extraSection = extra.length > 0 && (
    <PhoneListSection title="Extra working days" count={extra.length}>
      {extra.map((d) => (
        <PhoneListRow key={d.id} id={d.id} title={d.reason} avatar={<DateTile date={d.date} />} onOpen={() => open(d)} selected={d.id === selectedId}>
          {WEEKDAY.format(dayFromKey(d.date))} · {peopleOf(d)} work{d.scope === 'ALL' && 's'}
        </PhoneListRow>
      ))}
    </PhoneListSection>
  );

  return (
    <WorkPage title="Holidays">
      <WorkToolbar
        scope={scope}
        search={{ value: search, onChange: setSearch, label: 'Search holidays by name', placeholder: 'Search holidays' }}
        actions={!isPhone && <YearStepper year={year} onChange={setYear} />}
        primary={canManage ? { label: 'Add', menu: addActions } : undefined}
      />
      {isPhone && <YearStepper year={year} summary={summary} onChange={setYear} />}

      <SplitView
        side={(
          <>
            {openHoliday && (
              <HolidayDetail
                halfDayTime={rules?.halfDayTime ?? DEFAULT_HALF_DAY_TIME}
                key={openHoliday.id}
                holiday={openHoliday}
                today={today}
                teams={teamsOf(openHoliday)}
                onEdit={canManage ? () => setForm(openHoliday) : undefined}
                onRemove={canManage ? () => void askRemoveHoliday(openHoliday) : undefined}
                onLeave={close}
              />
            )}
            {openExtra && (
              <ExtraDayDetail key={openExtra.id} day={openExtra} today={today} who={peopleOf(openExtra)} holiday={nameByDate.get(openExtra.date)} onRemove={() => void askRemoveExtra(openExtra)} onLeave={close} />
            )}
            {beside && extraSection}
          </>
        )}
      >
        {!beside && extraSection}
        {isPending && <PhoneListSkeleton label="Loading holidays" />}
        {isError && <InlineError message="We couldn't load the holidays. Check your connection and try again." onRetry={() => void refetch()} />}
        {!isPending && !isError && !isFetching && groups.length === 0 && (
          <PhoneEmpty icon={CalendarOff} title={needle ? 'No holiday matches' : `No holidays in ${year} yet`} text={needle ? 'Try another name.' : canManage ? 'Add one, or start with the national holidays.' : 'Admin or PC adds the holidays for the year.'}>
            {canManage && !needle && <Button variant="outline" onClick={() => void addNational()} className="mt-3 font-display">Add national holidays</Button>}
          </PhoneEmpty>
        )}
        {groups.map(({ title, list }) => (
          <PhoneListSection key={title} title={title} count={list.length} aside={!isPhone && title === groups[0].title && <span className="font-medium text-text-muted">{summary}</span>}>
            {list.map((h) => (
              <PhoneListRow key={h.id} id={h.id} title={h.name} avatar={<DateTile date={h.date} on={h.id === nextId} />} onOpen={() => open(h)} selected={h.id === selectedId}>
                {holidayLine(h)}
              </PhoneListRow>
            ))}
          </PhoneListSection>
        ))}
      </SplitView>

      {canManage && <Fab sheetTitle="Add" actions={addActions.map(({ hint, ...action }) => ({ ...action, description: hint }))} />}
      {form === 'extra' && <ExtraWorkingDayForm today={today} holidayNames={nameByDate} onClose={() => setForm(null)} />}
      {form && form !== 'extra' && (
        <HolidayForm holiday={form === 'holiday' ? undefined : form} taken={taken} today={today} usualDepartmentIds={usualDepartmentIds} onClose={() => setForm(null)} />
      )}
    </WorkPage>
  );
};
