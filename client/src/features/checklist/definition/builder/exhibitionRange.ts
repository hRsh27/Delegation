export const MAX_EVENT_DAYS = 366;

const DAY_MS = 86_400_000;
const KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

const parseKey = (key: string): number | null => {
  const m = KEY.exec(key);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const ms = Date.UTC(y, mo - 1, d);
  const back = new Date(ms);
  return back.getUTCFullYear() === y && back.getUTCMonth() === mo - 1 && back.getUTCDate() === d ? ms : null;
};

export interface MonthRuns {
  key: string;
  label: string;
  days: number[];
}

export type RangeStatus = 'ok' | 'empty' | 'invalid' | 'backwards' | 'too-long' | 'no-run-days';

export interface RangeSummary {
  status: RangeStatus;
  span: number;
  months: MonthRuns[];
  runDays: number;
}

const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric', timeZone: 'UTC' });

const none = (status: RangeStatus, span = 0): RangeSummary => ({ status, span, months: [], runDays: 0 });

export const summariseRange = (start: string, end: string, weekdays: readonly number[]): RangeSummary => {
  if (!start || !end) return none('empty');
  const from = parseKey(start);
  const to = parseKey(end);
  if (from === null || to === null) return none('invalid');
  if (to < from) return none('backwards');
  const span = Math.round((to - from) / DAY_MS) + 1;
  if (span > MAX_EVENT_DAYS) return none('too-long', span);

  const picked = new Set(weekdays);
  const months: MonthRuns[] = [];
  let runDays = 0;
  for (let i = 0; i < span; i++) {
    const day = new Date(from + i * DAY_MS);
    if (!picked.has(day.getUTCDay())) continue;
    const key = `${day.getUTCFullYear()}-${String(day.getUTCMonth() + 1).padStart(2, '0')}`;
    let bucket = months[months.length - 1];
    if (!bucket || bucket.key !== key) {
      bucket = { key, label: monthLabel.format(day), days: [] };
      months.push(bucket);
    }
    bucket.days.push(day.getUTCDate());
    runDays++;
  }
  return { status: runDays === 0 ? 'no-run-days' : 'ok', span, months, runDays };
};

export const rangeProblem = (summary: RangeSummary): string | null => {
  switch (summary.status) {
    case 'backwards': return 'The last day can’t be before the start date.';
    case 'invalid': return 'Pick real dates for the start and the last day.';
    case 'too-long': return `An exhibition can run at most ${MAX_EVENT_DAYS} days.`;
    case 'no-run-days': return 'None of the days you picked fall between the start and the last day.';
    default: return null;
  }
};

export const MAX_EXHIBITIONS = 60;

export interface ExhibitionDraft {
  start: string;
  end: string;
  location: string;
  venue: string;
  venueClass: string;
}

export const BLANK_EXHIBITION: ExhibitionDraft = { start: '', end: '', location: '', venue: '', venueClass: '' };

const rowProblem = (row: ExhibitionDraft): string | null => {
  if (!row.start || !row.end) return 'Pick the first and the last day.';
  const from = parseKey(row.start);
  const to = parseKey(row.end);
  if (from === null || to === null) return 'Pick real dates.';
  if (to < from) return 'The last day can’t be before the start.';
  if ((to - from) / DAY_MS + 1 > MAX_EVENT_DAYS) return `An exhibition can run at most ${MAX_EVENT_DAYS} days.`;
  return null;
};

export const rosterRowProblems = (rows: readonly ExhibitionDraft[]): (string | null)[] => {
  const problems = rows.map(rowProblem);
  const order = rows.map((_, i) => i).filter((i) => problems[i] === null).sort((a, b) => (rows[a].start < rows[b].start ? -1 : rows[a].start > rows[b].start ? 1 : 0));
  let lastEnd = '';
  for (const i of order) {
    if (lastEnd && rows[i].start <= lastEnd) problems[i] = 'Shares a day with another exhibition.';
    else lastEnd = rows[i].end;
  }
  return problems;
};

export const rosterProblem = (rows: readonly ExhibitionDraft[]): string | null => {
  if (rows.length > MAX_EXHIBITIONS) return `A roster can hold at most ${MAX_EXHIBITIONS} exhibitions.`;
  return rosterRowProblems(rows).find((p) => p !== null) ?? null;
};

export const rosterEnvelope = (rows: readonly ExhibitionDraft[]): { start: string; end: string } | null => {
  const sound = rows.filter((r) => rowProblem(r) === null);
  if (sound.length === 0) return null;
  return {
    start: sound.reduce((a, r) => (r.start < a ? r.start : a), sound[0].start),
    end: sound.reduce((a, r) => (r.end > a ? r.end : a), sound[0].end),
  };
};

export const rosterRunDays = (rows: readonly ExhibitionDraft[], weekdays: readonly number[]): number =>
  rows.reduce((total, r) => total + (rowProblem(r) === null ? summariseRange(r.start, r.end, weekdays).runDays : 0), 0);

export const rosterToPayload = (rows: readonly ExhibitionDraft[]) =>
  [...rows]
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0))
    .map((r) => ({
      start: r.start,
      end: r.end,
      ...(r.location.trim() ? { location: r.location.trim() } : {}),
      ...(r.venue.trim() ? { venue: r.venue.trim() } : {}),
      ...(r.venueClass.trim() ? { venueClass: r.venueClass.trim() } : {}),
    }));

export const rosterFromPayload = (ranges: readonly { start: string; end: string; location?: string; venue?: string; venueClass?: string }[] | null | undefined): ExhibitionDraft[] =>
  (ranges ?? []).map((r) => ({ start: r.start.slice(0, 10), end: r.end.slice(0, 10), location: r.location ?? '', venue: r.venue ?? '', venueClass: r.venueClass ?? '' }));

export const formatRangeDays = (start: string, end: string): string => {
  const from = parseKey(start);
  const to = parseKey(end);
  if (from === null || to === null) return '';
  const a = new Date(from);
  const b = new Date(to);
  const month = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', timeZone: 'UTC' });
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return `${a.getUTCDate()} ${month(a)} ${a.getUTCFullYear()} - ${b.getUTCDate()} ${month(b)} ${b.getUTCFullYear()}`;
  if (a.getUTCMonth() !== b.getUTCMonth()) return `${a.getUTCDate()} ${month(a)} - ${b.getUTCDate()} ${month(b)}`;
  return a.getUTCDate() === b.getUTCDate() ? `${a.getUTCDate()} ${month(a)}` : `${a.getUTCDate()}-${b.getUTCDate()} ${month(a)}`;
};

export const rosterSentence = (rows: readonly ExhibitionDraft[], weekdays: readonly number[]): string => {
  const envelope = rosterEnvelope(rows);
  const runs = rosterRunDays(rows, weekdays);
  const count = `${rows.length} ${rows.length === 1 ? 'exhibition' : 'exhibitions'}`;
  const span = envelope ? `, ${formatRangeDays(envelope.start, envelope.end).replace(' - ', ' to ')}` : '';
  return `${count}${span}, ${runs} run ${runs === 1 ? 'day' : 'days'}`;
};
