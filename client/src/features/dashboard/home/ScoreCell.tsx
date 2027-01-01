import { heatLook } from '../../../lib/heatScale';

/** One day's score as a small coloured box, or a dash when nothing was due. */
export const ScoreCell = ({ value }: { value: number | null }) => (
  value === null
    ? <span className="text-text-light">–</span>
    : <span style={heatLook(value)} className="flex h-7 w-full items-center justify-center rounded-md t-meta font-display font-semibold tabular-nums">{Math.round(value)}</span>
);
