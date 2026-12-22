import type { ExplorerRow } from '../../../../api/scores';
import { formatWeekdays } from '../../../../components';
import { hasPeople, peopleText, type PeopleCount } from '../../orgCounts';
import { scoresHref, type ScoreKind } from '../orgScoreData';
import type { DetailFact } from './DetailSheet';

export interface ScoreWindow {
  from: string;
  to: string;
}

export const scoreFact = (kind: ScoreKind, id: string, name: string, row: ExplorerRow | undefined, { from, to }: ScoreWindow): DetailFact => {
  const overall = row?.overall ?? null;
  return { label: 'This month', value: overall === null ? 'Open scores' : `${Math.round(overall)}%`, to: scoresHref(kind, id, name, from, to) };
};

export const peopleFact = (filter: 'dept' | 'store', id: string, counts: ReadonlyMap<string, PeopleCount> | undefined, count: PeopleCount | undefined): DetailFact => {
  const label = 'People';
  if (!counts) return { label, value: '-' };
  if (!count || !hasPeople(count)) return { label, value: 'Nobody yet' };
  return { label, value: peopleText(count), to: `?${new URLSearchParams({ tab: 'users', [filter]: id }).toString()}` };
};

export const weekOffFact = (days: number[] | null | undefined): DetailFact[] =>
  days?.length ? [{ label: 'Weekly off', value: formatWeekdays(days) }] : [];
