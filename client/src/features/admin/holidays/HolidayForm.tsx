import { useState } from 'react';
import { Info } from 'lucide-react';
import { toast } from 'sonner';
import { useConfirm, type DateRangeValue } from '../../../components';
import type { Holiday } from '../../../api/holidays';
import { dayFromKey, keyFromDay, longDayText } from '../../../lib/dayText';
import { FormChoices, FormDate, FormInfo, FormRows, FormText } from '../../workPage/form/FormFields';
import { FormWindow } from '../../workPage/form/FormWindow';
import { previewHolidayClears, useCreateHolidayMutation, useCreateHolidaysMutation, useUpdateHolidayMutation } from './hook';
import { datesBetween, holidayClearsText } from './holidayDates';
import { TeamsField } from './TeamsField';

type Who = 'everyone' | 'some';

const WHO = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'some', label: 'Some teams work' },
] as const;

const sameIds = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id) => b.includes(id));

interface HolidayFormProps {
  /** The holiday being changed. Its date stays. */
  holiday?: Holiday;
  /** Dates that are holidays already. */
  taken: ReadonlySet<string>;
  today: string;
  /** Who worked on the last holiday the store stayed open, offered first. */
  usualDepartmentIds: readonly string[];
  onClose: () => void;
}

export const HolidayForm = ({ holiday, taken, today, usualDepartmentIds, onClose }: HolidayFormProps) => {
  const confirm = useConfirm();
  const createOne = useCreateHolidayMutation();
  const createMany = useCreateHolidaysMutation();
  const update = useUpdateHolidayMutation();
  const savedIds = holiday?.openDepartmentIds ?? [];

  const [days, setDays] = useState<DateRangeValue>({ from: null, to: null });
  const [name, setName] = useState(holiday?.name ?? '');
  const [who, setWho] = useState<Who>(savedIds.length ? 'some' : 'everyone');
  const [departmentIds, setDepartmentIds] = useState<string[]>(savedIds);
  const [checking, setChecking] = useState(false);

  const first = days.from && keyFromDay(days.from);
  const last = days.to && keyFromDay(days.to);
  const dates = !first ? [] : last && last > first ? datesBetween(first, last) : [first];
  const openDepartmentIds = who === 'some' ? departmentIds : [];
  const title = name.trim();
  const saving = checking || createOne.isPending || createMany.isPending || update.isPending;
  const dirty = holiday ? title !== holiday.name || !sameIds(openDepartmentIds, savedIds) : !!(first || title);
  const ready = (!!holiday || dates.length > 0) && !!title && (who === 'everyone' || departmentIds.length > 0) && dirty;

  const pickWho = (next: Who) => {
    setWho(next);
    if (next === 'some' && !departmentIds.length) setDepartmentIds([...usualDepartmentIds]);
  };

  /** Today and past days may have checklists on them already, so the ones that would go are counted first. */
  const confirmClears = async (): Promise<boolean> => {
    const started = holiday
      ? (holiday.date <= today && !sameIds(openDepartmentIds, savedIds) ? [holiday.date] : [])
      : dates.filter((d) => d <= today && !taken.has(d));
    if (!started.length) return true;
    setChecking(true);
    try {
      const description = holidayClearsText(await previewHolidayClears(started, openDepartmentIds));
      return !description || await confirm({ title: `Save ${title}?`, description, confirmLabel: 'Save holiday', cancelLabel: 'Go back', variant: 'danger', plain: true });
    } catch {
      toast.error("Couldn't check that date. Try again.");
      return false;
    } finally {
      setChecking(false);
    }
  };

  const submit = async () => {
    if (!(await confirmClears())) return;
    const done = { onSuccess: onClose };
    if (holiday) update.mutate({ id: holiday.id, name: title, openDepartmentIds }, done);
    else if (dates.length === 1) createOne.mutate({ date: dates[0], name: title, openDepartmentIds }, done);
    else createMany.mutate(dates.map((date) => ({ date, name: title, openDepartmentIds })), done);
  };

  return (
    <FormWindow
      title={holiday ? 'Change holiday' : 'Add a holiday'}
      description={holiday ? longDayText(dayFromKey(holiday.date)) : 'No checklists are made that day for people who are off.'}
      showDescription={!!holiday}
      submitLabel={dates.length > 1 ? `Save ${dates.length} days` : 'Save holiday'}
      ready={ready}
      saving={saving}
      dirty={dirty}
      onClose={onClose}
      onSubmit={() => void submit()}
    >
      <FormText label="Name" value={name} onChange={setName} maxLength={100} placeholder="Such as Diwali" />
      {!holiday && (
        <FormRows>
          <FormDate label="First day" value={days.from} onChange={(from) => setDays({ from, to: from && days.to && days.to > from ? days.to : null })} />
          <FormDate label="Last day" optional placeholder="Same day" value={days.to} minDate={days.from ?? undefined} disabled={!days.from} onChange={(to) => setDays({ from: days.from, to })} />
        </FormRows>
      )}
      <FormChoices label="Who is off?" options={WHO} value={who} onPick={pickWho} />
      {who === 'some' && <TeamsField label="Teams that work" selected={departmentIds} onChange={setDepartmentIds} />}
      <FormInfo icon={Info}>{who === 'some' ? 'These teams get their checklists as usual.' : 'No checklists are made on this day for people who are off.'}</FormInfo>
    </FormWindow>
  );
};
