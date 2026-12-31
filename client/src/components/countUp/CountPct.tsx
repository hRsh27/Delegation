import { formatPctFixed } from '../../lib/percent';
import { CountUp } from './CountUp';

/** A score that counts to its new value, or the dash of a score that is not there. */
export const CountPct = ({ value }: { value: number | null }) => (
  value === null ? <>{formatPctFixed(value)}</> : <CountUp value={value} decimals={1} format={formatPctFixed} />
);
