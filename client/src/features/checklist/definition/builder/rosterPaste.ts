import { BLANK_EXHIBITION, MAX_EXHIBITIONS, type ExhibitionDraft } from './exhibitionRange';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const monthOf = (word: string | undefined): number => (word ? MONTHS.indexOf(word.slice(0, 3).toLowerCase()) + 1 : 0);

const isMonthWord = (cell: string): boolean => /^[A-Za-z]{3,9}$/.test(cell) && monthOf(cell) > 0 && MONTHS.some((m) => cell.toLowerCase().startsWith(m));

const key = (year: number, month: number, day: number): string | null => {
  const date = new Date(Date.UTC(year, month - 1, day));
  const real = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return real ? date.toISOString().slice(0, 10) : null;
};

const SPAN = /^(\d{1,2})\s*([A-Za-z]{3,9})?\s*(\d{4})?\s*(?:-|–|—|to)\s*(\d{1,2})\s*([A-Za-z]{3,9})?\s*(\d{4})?$/i;
const SINGLE = /^(\d{1,2})\s*([A-Za-z]{3,9})\s*(\d{4})?$/i;

export const parseDaySpan = (text: string, year: number, fallbackMonth = 0): { start: string; end: string } | null => {
  const cell = text.trim();
  const span = SPAN.exec(cell);
  const single = span ? null : SINGLE.exec(cell);
  if (!span && !single) return null;
  const [d1, m1, y1, d2, m2, y2] = span
    ? [span[1], span[2], span[3], span[4], span[5], span[6]]
    : [single![1], single![2], single![3], single![1], single![2], single![3]];
  const endMonth = monthOf(m2) || monthOf(m1) || fallbackMonth;
  const startMonth = monthOf(m1) || endMonth;
  if (!startMonth || !endMonth) return null;
  const startYear = y1 ? Number(y1) : y2 ? Number(y2) - (endMonth < startMonth ? 1 : 0) : year;
  const endYear = y2 ? Number(y2) : startYear + (endMonth < startMonth ? 1 : 0);
  const start = key(startYear, startMonth, Number(d1));
  const end = key(endYear, endMonth, Number(d2));
  return start && end ? { start, end } : null;
};

export interface RosterPaste {
  rows: ExhibitionDraft[];
  skipped: { line: number; reason: string }[];
}

const isHeader = (cells: string[]): boolean => cells.some((c) => /^(location|venue|dates?|class)$/i.test(c));
const isClass = (cell: string): boolean => /^[A-Za-z0-9]{1,3}$/.test(cell) && !isMonthWord(cell) && !/^\d+$/.test(cell);

export const parseRosterText = (text: string, year: number): RosterPaste => {
  const rows: ExhibitionDraft[] = [];
  const skipped: RosterPaste['skipped'] = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    if (!raw.trim()) return;
    const cells = (raw.includes('\t') ? raw.split('\t') : raw.split('|')).map((c) => c.trim()).filter(Boolean);
    if (cells.length < 2) {
      skipped.push({ line: index + 1, reason: 'Separate the columns with a tab (copy the rows from the sheet).' });
      return;
    }
    if (isHeader(cells)) return;
    const month = monthOf(cells.find(isMonthWord));
    const dateIndex = cells.findLastIndex((c) => parseDaySpan(c, year, month) !== null);
    const span = dateIndex >= 0 ? parseDaySpan(cells[dateIndex], year, month) : null;
    if (!span) {
      skipped.push({ line: index + 1, reason: 'No dates like "2-5 Dec" found.' });
      return;
    }
    if (rows.length >= MAX_EXHIBITIONS) {
      skipped.push({ line: index + 1, reason: `A roster holds at most ${MAX_EXHIBITIONS} exhibitions.` });
      return;
    }
    const rest = cells.filter((_, i) => i !== dateIndex);
    const venueClass = rest.slice(2).find((c) => isClass(c)) ?? '';
    rows.push({ ...BLANK_EXHIBITION, ...span, location: rest[0] ?? '', venue: rest[1] && !isMonthWord(rest[1]) && rest[1] !== venueClass ? rest[1] : '', venueClass });
  });
  return { rows, skipped };
};
