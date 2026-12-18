import { useMemo } from 'react';
import { SlidingTabs } from '../../components/slidingTabs';

interface PeriodTabControlProps<T extends string> {
  value: T;
  options: readonly T[];
  labels: Record<T, string>;
  /** Shorter words shown below sm, so a busy row still reads whole on a phone. */
  shortLabels?: Partial<Record<T, string>>;
  onChange: (value: T) => void;
  className?: string;
  fill?: boolean | 'phone';
  columns?: boolean;
  dense?: boolean;
}

export function PeriodTabControl<T extends string>({ value, options, labels, shortLabels, onChange, className, fill, columns }: PeriodTabControlProps<T>) {
  const items = useMemo(
    () => options.map((option) => ({ value: option, label: labels[option], shortLabel: shortLabels?.[option] })),
    [options, labels, shortLabels],
  );
  return <SlidingTabs label="View" value={value} options={items} onChange={onChange} size="sm" fill={columns || fill} className={className} />;
}
