import { Timer } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TatLegNumbers, TatLegRow } from '../../../api/ticket';
import { InlineError, PageBackButton } from '../../../components';
import { haptic } from '../../../lib/haptics';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PhoneEmpty } from '../../tasks/phone/PhoneEmpty';
import { PhoneListSection, PhoneListSkeleton } from '../../tasks/phone/PhoneListRow';
import { PhoneTabBar } from '../../tasks/phone/PhoneTabBar';
import { PHONE_ROW_CLASS } from '../../tasks/phone/phoneClasses';
import { PHONE_PAGE_TINT } from '../../tasks/phone/phoneTaskDisplay';

export type TatLegGroup = 'people' | 'departments';

const TABS: { value: TatLegGroup; label: string }[] = [
  { value: 'people', label: 'People' },
  { value: 'departments', label: 'Teams' },
];

const PERIODS = [
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
  { value: '365', label: '1 year' },
];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const oneDecimal = (n: number) => Math.round(n * 10) / 10;

const averageText = (hours: number | null): string => {
  if (hours === null) return 'No time yet';
  if (hours < 1) return plural(Math.max(1, Math.round(hours * 60)), 'minute');
  return hours < 24 ? plural(oneDecimal(hours), 'hour') : plural(oneDecimal(hours / 24), 'day');
};

const LegSection = ({ title, rows, legOf }: { title: string; rows: readonly TatLegRow[]; legOf: (row: TatLegRow) => TatLegNumbers }) => {
  const measured = rows.filter((row) => legOf(row).measured > 0).sort((a, b) => (legOf(b).avgHours ?? 0) - (legOf(a).avgHours ?? 0));
  if (measured.length === 0) return null;
  return (
    <PhoneListSection title={title} count={measured.length}>
      {measured.map((row) => {
        const leg = legOf(row);
        return (
          <li key={row.id} className={cn(PHONE_ROW_CLASS, 'gap-3 px-3 py-2.5')}>
            <PhoneAvatar name={row.name} />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="line-clamp-2 break-words t-card font-display font-semibold text-text">{row.name}</span>
              <span className="t-meta tabular-nums text-text-muted">{plural(leg.measured, 'ticket')}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-0.5 tabular-nums">
              <span className="t-card font-display font-semibold text-text">{averageText(leg.avgHours)}</span>
              <span className={cn('t-meta font-semibold', leg.breaches > 0 ? 'text-alert dark:text-danger' : 'text-success')}>{leg.breaches > 0 ? `${leg.breaches} late` : 'None late'}</span>
            </span>
          </li>
        );
      })}
    </PhoneListSection>
  );
};

interface PhoneTatLegReportProps {
  group: TatLegGroup;
  onGroup: (group: TatLegGroup) => void;
  days: string;
  onDays: (days: string) => void;
  rows: readonly TatLegRow[];
  targetHours?: number;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

/** How fast tickets are done, on a phone: the slowest average first. */
export const PhoneTatLegReport = ({ group, onGroup, days, onDays, rows, targetHours, isLoading, isError, onRetry }: PhoneTatLegReportProps) => {
  const nothing = rows.every((row) => row.user.measured === 0 && row.hod.measured === 0);
  return (
    <div className="isolate -mt-3.5 flex w-full flex-col gap-3">
      <div aria-hidden="true" className={cn('fixed inset-0 -z-10', PHONE_PAGE_TINT)} />
      <PageBackButton />
      <h1 className="sr-only">Ticket speed</h1>
      <PhoneTabBar scope={{ value: group, onChange: onGroup, tabs: TABS }} />
      <div role="group" aria-label="Period" className="flex rounded-full bg-surface px-1">
        {PERIODS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={days === value}
            onClick={() => { haptic('tap'); onDays(value); }}
            className="group flex min-h-11 flex-1 cursor-pointer items-center outline-none [-webkit-tap-highlight-color:transparent]"
          >
            <span className={cn(
              'flex h-9 flex-1 items-center justify-center rounded-full t-meta font-display transition-colors duration-150 ease-out group-focus-visible:ring-2 group-focus-visible:ring-primary-500/40',
              days === value ? 'bg-primary-600 font-semibold text-white' : 'font-medium text-text-muted',
            )}
            >
              {label}
            </span>
          </button>
        ))}
      </div>
      {isError ? <InlineError message="We couldn't load the times." onRetry={onRetry} /> : isLoading ? <PhoneListSkeleton label="Loading times" /> : nothing ? (
        <PhoneEmpty icon={Timer} title="Nothing to measure yet" text="No ticket was finished or decided in this time." />
      ) : (
        <div className="flex flex-col gap-4">
          <LegSection title="Time to finish" rows={rows} legOf={(row) => row.user} />
          <LegSection title="Time to decide, as head" rows={rows} legOf={(row) => row.hod} />
          <p className="px-1 t-meta text-text-muted">
            The average for each {group === 'people' ? 'person' : 'team'}. Late means past the due time{targetHours ? `, or over ${plural(targetHours, 'hour')} to decide` : ''}.
          </p>
        </div>
      )}
    </div>
  );
};
