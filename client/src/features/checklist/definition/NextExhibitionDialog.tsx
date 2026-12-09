import { useMemo, useState } from 'react';
import { CalendarPlus, Info } from 'lucide-react';
import { Button, DatePicker, Modal } from '../../../components';
import type { ExhibitionRange } from '../../../api/checklistDefinitions';
import { useStartNextExhibitionMutation } from '../hook';
import { orgDayKey } from '../orgTime';
import { parseDateStr, toDateStr } from './builder/scheduleDates';

interface NextExhibitionDialogProps {
  open: boolean;
  onClose: () => void;
  definitionId: string;
  ranges: ExhibitionRange[];
}

const FIELD = 'h-10 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-sm font-display text-text outline-none transition-[border-color,box-shadow] duration-200 ease-out placeholder:text-text-light hover:border-border-hover focus:border-primary-400 focus-visible:ring-2 focus-visible:ring-primary-500/30 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:h-11';
const LABEL = 't-meta font-display font-semibold text-text-secondary';
const DAY_MS = 24 * 60 * 60 * 1000;

const shiftKey = (key: string, days: number) => new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
const dayLabel = (key: string) => new Date(`${key}T00:00:00Z`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const placeOf = (r: ExhibitionRange) => [r.location, r.venue].filter(Boolean).join(', ');

// Ends the running exhibition yesterday and starts a new one today, so the next checklist begins fresh.
export const NextExhibitionDialog = ({ open, onClose, definitionId, ranges }: NextExhibitionDialogProps) => {
  // Read once when the dialog opens; it is mounted only while open.
  const [today] = useState(() => orgDayKey(Date.now()));
  const current = useMemo(() => ranges.find((r) => r.start <= today && today <= r.end) ?? null, [ranges, today]);
  const nextPlanned = useMemo(() => ranges.filter((r) => r.start > today).sort((a, b) => a.start.localeCompare(b.start))[0] ?? null, [ranges, today]);
  const [end, setEnd] = useState(today);
  const [location, setLocation] = useState('');
  const [venue, setVenue] = useState('');
  const mutation = useStartNextExhibitionMutation();

  const startedToday = current?.start === today;
  const problem = startedToday
    ? 'This exhibition started today. Change its dates in the builder instead.'
    : !end
      ? 'Pick the last day.'
      : end < today
        ? "The last day can't be before today."
        : nextPlanned && end >= nextPlanned.start
          ? `The next planned exhibition starts ${dayLabel(nextPlanned.start)}. Pick a last day before it.`
          : null;

  const submit = () => {
    if (problem || mutation.isPending) return;
    mutation.mutate(
      { id: definitionId, end, location: location.trim() || undefined, venue: venue.trim() || undefined },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      icon={<CalendarPlus className="size-5" />}
      title="Start next exhibition"
      description={`Starts today, ${dayLabel(today)}. One checklist for the whole exhibition.`}
      dirty={!!(location || venue)}
      footer={
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-end">
          <Button variant="ghost" onClick={onClose} className="w-full sm:w-auto pointer-coarse:h-11">Cancel</Button>
          <Button onClick={submit} disabled={!!problem} isLoading={mutation.isPending} className="w-full sm:w-auto pointer-coarse:h-11">
            Start today
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-2 rounded-xl border border-border/60 bg-surface-hover/40 p-3">
          <Info size={15} className="mt-0.5 shrink-0 text-text-muted" aria-hidden="true" />
          <p className="t-meta font-display leading-snug text-text-secondary">
            {current && !startedToday
              ? <>Running now{placeOf(current) ? `: ${placeOf(current)}` : ''}. It ends {dayLabel(shiftKey(today, -1))}, and its checklist closes and stays in history.</>
              : current
                ? <>An exhibition already started today.</>
                : <>No exhibition is running today. This adds a new one to the roster.</>}
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className={LABEL}>Last day</span>
          <DatePicker
            value={parseDateStr(end)}
            onChange={(d) => setEnd(d ? toDateStr(d) : '')}
            minDate={parseDateStr(today) ?? undefined}
            placeholder="Last day"
            className="w-full"
            triggerClassName="h-10 rounded-lg pointer-coarse:h-11"
            disabled={startedToday}
            hideQuickPicks
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="next-exhibition-location" className={LABEL}>Location</label>
            <input id="next-exhibition-location" className={FIELD} value={location} maxLength={80} placeholder="Optional" disabled={startedToday} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="next-exhibition-venue" className={LABEL}>Venue</label>
            <input id="next-exhibition-venue" className={FIELD} value={venue} maxLength={120} placeholder="Optional" disabled={startedToday} onChange={(e) => setVenue(e.target.value)} />
          </div>
        </div>

        {problem && end && <p role="alert" className="t-meta font-display font-medium text-danger">{problem}</p>}
        <p className="t-meta font-display text-text-muted">Every exhibition checklist on these stores moves to the new exhibition too.</p>
      </div>
    </Modal>
  );
};
