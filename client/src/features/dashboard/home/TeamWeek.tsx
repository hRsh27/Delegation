import { ScoreCell } from './ScoreCell';
import { useTeamWeek, type TeamView } from './teamScores';
import { CARD_CLASS } from '@/components/card';
import { cn } from '@/lib/utils';

const MAX_ROWS = 10;

/** A phone's table of the last seven days. Wider screens show the same days beside each name in `TeamToday`. */
export const TeamWeek = ({ view }: { view: TeamView }) => {
  const { days, rows } = useTeamWeek(view);
  const scored = rows.filter((r) => r.average !== null).slice(0, MAX_ROWS);
  if (!scored.length) return null;
  return (
    <section aria-labelledby="team-week-heading" className="flex flex-col gap-1.5">
      <h2 id="team-week-heading" className="px-1 t-meta font-display font-semibold text-text-secondary">Last 7 days</h2>
      <div className={cn(CARD_CLASS, 'p-2')}>
        <table className="w-full table-fixed border-separate border-spacing-0.5 text-center t-meta">
          <thead>
            <tr className="h-7 font-display text-text-muted">
              <th scope="col" className="w-18"><span className="sr-only">Name</span></th>
              {days.map((day) => <th key={day} scope="col" className="font-medium tabular-nums">{Number(day.slice(8))}</th>)}
              <th scope="col" className="w-9 font-medium">Avg</th>
            </tr>
          </thead>
          <tbody>
            {scored.map((row) => (
              <tr key={row.id}>
                <th scope="row" title={row.name} className="truncate pl-1 text-left font-display font-semibold text-text">{view === 'person' ? row.name.split(' ')[0] : row.name}</th>
                {row.scores.map((value, i) => <td key={days[i]} className="p-0"><ScoreCell value={value} /></td>)}
                <td className="font-display font-semibold tabular-nums text-text">{row.average === null ? '–' : Math.round(row.average)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
