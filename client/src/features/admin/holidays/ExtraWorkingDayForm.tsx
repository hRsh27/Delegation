import { useMemo, useState } from 'react';
import { Bell } from 'lucide-react';
import { AppliedFilterChip, ToggleChip, UserMultiSelect } from '../../../components';
import type { ExtraWorkingDayScope } from '../../../api/extraWorkingDays';
import { dayFromKey, dayText, keyFromDay } from '../../../lib/dayText';
import { useDepartmentsQuery, useStoresQuery } from '../../tickets/hook';
import { FormBlock, FormChoices, FormDate, FormInfo, FormRows, FormText } from '../../workPage/form/FormFields';
import { FormWindow } from '../../workPage/form/FormWindow';
import { useCreateExtraWorkingDayMutation } from './hook';
import { sundaysFrom } from './holidayDates';
import { TeamsField } from './TeamsField';

const SCOPES = [
  { value: 'ALL', label: 'Everyone' },
  { value: 'DEPARTMENT', label: 'Teams' },
  { value: 'STORE', label: 'Stores' },
  { value: 'PEOPLE', label: 'People' },
] as const;
const MAX_DATES = 31;

type Quick = 'next' | 'month';
const QUICK = [
  { value: 'next', label: 'Next Sunday' },
  { value: 'month', label: 'Every Sunday this month' },
] as const;

interface ExtraWorkingDayFormProps {
  today: string;
  holidayNames: ReadonlyMap<string, string>;
  onClose: () => void;
}

export const ExtraWorkingDayForm = ({ today, holidayNames, onClose }: ExtraWorkingDayFormProps) => {
  const [dates, setDates] = useState<string[]>([]);
  const [reason, setReason] = useState('');
  const [scope, setScope] = useState<ExtraWorkingDayScope>('ALL');
  const [targetIds, setTargetIds] = useState<string[]>([]);
  const create = useCreateExtraWorkingDayMutation();
  const { data: departments = [] } = useDepartmentsQuery();
  const { data: stores = [] } = useStoresQuery();

  const sundays = useMemo<Record<Quick, string[]>>(() => ({ next: sundaysFrom(today, false), month: sundaysFrom(today, true) }), [today]);
  const picked = (['next', 'month'] as const).find((key) => sundays[key].join() === dates.join()) ?? null;
  const addDate = (day: Date | null) => {
    if (day) setDates((current) => [...new Set([...current, keyFromDay(day)])].sort().slice(0, MAX_DATES));
  };
  const toggle = (id: string) => setTargetIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  const ready = dates.length > 0 && !!reason.trim() && (scope === 'ALL' || targetIds.length > 0);

  return (
    <FormWindow
      title="Extra working day"
      description="Checklists run that day for the people you choose. Everyone else stays off."
      submitLabel={dates.length > 1 ? `Save ${dates.length} working days` : 'Save working day'}
      ready={ready}
      saving={create.isPending}
      dirty={dates.length > 0 || !!reason.trim()}
      onClose={onClose}
      onSubmit={() => create.mutate({ dates, reason: reason.trim(), scope, targetIds: scope === 'ALL' ? [] : targetIds }, { onSuccess: onClose })}
    >
      <FormChoices label="Quick choice" options={QUICK} value={picked} onPick={(key) => setDates(sundays[key])} />
      <FormRows>
        <FormDate label={dates.length ? 'Another day' : 'Day'} optional={dates.length > 0} value={null} minDate={dayFromKey(today)} onChange={addDate} />
      </FormRows>
      {dates.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {dates.map((date) => {
            const day = dayText(dayFromKey(date));
            const holiday = holidayNames.get(date);
            return <AppliedFilterChip key={date} label={holiday ? `${day} (${holiday})` : day} onRemove={() => setDates((current) => current.filter((x) => x !== date))} />;
          })}
        </div>
      )}
      <FormText label="Reason" value={reason} onChange={setReason} maxLength={100} placeholder="Such as stock count" />
      <FormChoices label="Who works?" options={SCOPES} value={scope} onPick={(next) => { setScope(next); setTargetIds([]); }} />
      {scope === 'DEPARTMENT' && <TeamsField label="Teams" selected={targetIds} onChange={setTargetIds} />}
      {scope === 'STORE' && (
        <FormBlock label="Stores">
          <div className="flex flex-wrap gap-2">
            {stores.filter((s) => s.isActive !== false).map((s) => <ToggleChip key={s.id} on={targetIds.includes(s.id)} onClick={() => toggle(s.id)}>{s.name}</ToggleChip>)}
          </div>
        </FormBlock>
      )}
      {scope === 'PEOPLE' && <UserMultiSelect all growOnPhone selected={targetIds} onChange={setTargetIds} departments={departments} />}
      <FormInfo icon={Bell}>They see a notice on Home before the day.</FormInfo>
    </FormWindow>
  );
};
