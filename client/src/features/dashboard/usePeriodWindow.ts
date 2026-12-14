import { useState } from 'react';
import { useOrgToday } from '../checklist/useOrgToday';
import { PERIOD_LABEL, windowFor, type ScorePeriod } from './scorePeriods';

export type PeriodWindow = ReturnType<typeof windowFor>;

/** A period choice plus how many periods back it is, with everything a PeriodStepper needs to walk it. */
export const usePeriodWindow = <S extends ScorePeriod>(initial: S, windowOf: (period: S, offset: number, today: string) => PeriodWindow = windowFor) => {
  const today = useOrgToday();
  const [scope, setScopeValue] = useState<S>(initial);
  const [offset, setOffset] = useState(0);
  const win = windowOf(scope, offset, today);
  const noun = PERIOD_LABEL[scope].toLowerCase();
  const isPast = offset < 0;

  const setScope = (next: S) => {
    setScopeValue(next);
    setOffset(0);
  };

  const stepper = {
    label: win.label,
    onPrev: () => setOffset((o) => o - 1),
    onNext: () => setOffset((o) => Math.min(0, o + 1)),
    nextDisabled: !isPast,
    prevLabel: `Previous ${noun}`,
    nextLabel: `Next ${noun}`,
    todayLabel: isPast ? 'Latest' : undefined,
    onToday: isPast ? () => setOffset(0) : undefined,
  };

  return { scope, setScope, win, isPast, stepper };
};
