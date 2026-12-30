import { useState } from 'react';
import { AlignLeft, CalendarDays, Clock, Repeat, Shapes, Store, Tent, type LucideIcon } from 'lucide-react';
import { Textarea, formatWeekdays } from '../../../../../components';
import { useStoresQuery } from '../../../hook';
import { PICKER_SIZE, RECURRENCE_LABEL, RECURRENCE_REGISTRY } from '../../../recurrenceRegistry';
import { CHECKLIST_ICON_MAP } from '../../checklistIconMap';
import { ChecklistIconPicker, ChecklistNameField, type ChecklistDetailsFieldsProps } from '../../form/ChecklistDetailsFields';
import { BuilderQuickAdd } from '../BuilderQuickAdd';
import { BuilderSchedulePanel, type BuilderSchedulePanelProps, type SchedulePart } from '../BuilderSchedulePanel';
import { dueWindowSentence, monthlyDueLabel } from '../dueWindow';
import { rosterSentence } from '../exhibitionRange';
import { clockLabel, parseDay, pickedLabel, windowSentence } from '../scheduleSummary';
import { canOfferLateWindow, hasScheduleTimeMismatch, isOvernightWindow, isTimedRecurrence, lateWindowProblem } from '../scheduleWindow';
import { PhoneRow, PhoneRows } from './PhoneRow';
import { PhoneSheet } from './PhoneSheet';

interface BuilderSetupPhoneProps {
  details: ChecklistDetailsFieldsProps;
  schedule: Omit<BuilderSchedulePanelProps, 'only' | 'className'>;
  /** What is wrong with the last day or the exhibition dates, if anything. */
  endProblem: string | null;
  onStoreCreated: (storeId: string) => void;
}

type SetupSheet = SchedulePart | 'description' | 'icon';

const SHEET_TITLE: Record<SetupSheet, string> = {
  stores: 'Stores',
  repeats: 'Repeats',
  hours: 'Hours',
  starts: 'Starts',
  exhibition: 'Exhibition',
  description: 'Description',
  icon: 'Icon',
};

const SHEET_ICON: Record<SetupSheet, LucideIcon> = {
  stores: Store,
  repeats: Repeat,
  hours: Clock,
  starts: CalendarDays,
  exhibition: Tent,
  description: AlignLeft,
  icon: Shapes,
};

const MAX_NAMED_STORES = 2;

const dayLabel = (value: string) => parseDay(value)?.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

const repeatsLabel = ({ recurrence, activeWeekdays, occurrenceDays }: Pick<BuilderSchedulePanelProps, 'recurrence' | 'activeWeekdays' | 'occurrenceDays'>) => {
  const label = RECURRENCE_LABEL[recurrence];
  if (recurrence === 'DAILY') return `${label}, ${formatWeekdays(activeWeekdays)}`;
  if (recurrence === 'MONTHLY') return `${label}, ${monthlyDueLabel(occurrenceDays).toLowerCase()}`;
  if (!RECURRENCE_REGISTRY[recurrence].picker) return label;
  return occurrenceDays.length === PICKER_SIZE ? `${label}, ${pickedLabel(recurrence, occurrenceDays)}` : `${label}, pick ${PICKER_SIZE} days`;
};

/** Name and schedule on one phone screen: each setting shows its current value and opens on its own. */
export const BuilderSetupPhone = ({ details, schedule, endProblem, onStoreCreated }: BuilderSetupPhoneProps) => {
  const [sheet, setSheet] = useState<SetupSheet | null>(null);
  const { data: stores } = useStoresQuery();
  const { storeIds, recurrence, startDate, opensTime, cutoffTime, lateUntilTime, occurrenceDays, endDate, exhibitions, activeWeekdays, earlyDays, lateDays } = schedule;

  const pickedStores = (stores ?? []).filter((s) => storeIds.includes(s.id)).map((s) => s.name);
  const storesLabel = storeIds.length === 0
    ? 'Pick at least one'
    : pickedStores.length === storeIds.length && storeIds.length <= MAX_NAMED_STORES ? pickedStores.join(', ') : `${storeIds.length} ${storeIds.length === 1 ? 'store' : 'stores'}`;

  const hasRoster = recurrence === 'DAILY' && exhibitions.length > 0;
  const timed = isTimedRecurrence(recurrence) && !hasRoster;
  const hoursProblem = hasScheduleTimeMismatch(opensTime, cutoffTime) || lateWindowProblem(recurrence, opensTime, cutoffTime, lateUntilTime) !== null;
  const late = lateUntilTime && canOfferLateWindow(recurrence, opensTime, cutoffTime) ? `, late until ${clockLabel(lateUntilTime)}` : '';
  const needsPick = !!RECURRENCE_REGISTRY[recurrence].picker && occurrenceDays.length !== PICKER_SIZE;
  const exhibitionLabel = hasRoster ? rosterSentence(exhibitions, activeWeekdays) : endDate ? `Stops after ${dayLabel(endDate)}` : 'None';
  const startsLabel = dayLabel(startDate) ?? 'Pick a date';

  const row = (key: SetupSheet, value: Parameters<typeof PhoneRow>[0]['value'], alert = false, label = SHEET_TITLE[key], rowIcon = SHEET_ICON[key]) => (
    <PhoneRow icon={rowIcon} label={label} value={value} alert={alert} onOpen={() => setSheet(key)} />
  );

  const sheetBody = (open: SetupSheet) => {
    if (open === 'icon') return <ChecklistIconPicker icon={details.icon} onIconChange={details.onIconChange} />;
    if (open === 'description') {
      return (
        <Textarea
          id="checklist-description"
          label="Description"
          rows={5}
          placeholder="What it's for, and anything staff should know before they start"
          value={details.description}
          onChange={(e) => details.onDescriptionChange(e.target.value)}
        />
      );
    }
    return (
      <>
        <BuilderSchedulePanel {...schedule} only={open} />
        {open === 'stores' && <BuilderQuickAdd kinds={['store']} onStoreCreated={(store) => onStoreCreated(store.id)} />}
      </>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <ChecklistNameField name={details.name} onNameChange={details.onNameChange} onIconChange={details.onIconChange} />
      <PhoneRows>
        {row('stores', storesLabel, storeIds.length === 0)}
        {row('repeats', repeatsLabel(schedule), needsPick)}
        {timed && row('hours', `${windowSentence(opensTime, cutoffTime, isOvernightWindow(opensTime, cutoffTime))}${late}`, hoursProblem)}
        {!hasRoster && row(
          'starts',
          timed ? startsLabel : `${startsLabel}. ${dueWindowSentence(earlyDays, lateDays)}`,
          !startDate,
          recurrence === 'ONE_TIME' ? 'Due' : undefined,
        )}
        {recurrence === 'DAILY' && row('exhibition', endProblem ?? exhibitionLabel, endProblem !== null)}
        {row('description', details.description.trim() || 'Add')}
        {row('icon', details.icon.charAt(0).toUpperCase() + details.icon.slice(1), false, undefined, CHECKLIST_ICON_MAP[details.icon])}
      </PhoneRows>
      {sheet && <PhoneSheet title={SHEET_TITLE[sheet]} onClose={() => setSheet(null)}>{sheetBody(sheet)}</PhoneSheet>}
    </div>
  );
};
