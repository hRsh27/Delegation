import { CheckCheck, CircleDashed, Clock3, TimerOff, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BiPill } from '../admin/biDashboard/BiPill';
import { formatPct } from '../../lib/percent';
import { rateToneClass } from '../checklist/checklistDisplay';

export const ScorePct = ({ value, strong, className }: { value: number | null; strong?: boolean; className?: string }) => (
  <span className={cn('tabular-nums', strong ? 'font-bold' : 'font-semibold', value === null ? 'text-text-light' : rateToneClass(value), className)}>
    {formatPct(value)}
  </span>
);

/** Soft badges in one style: only the tone says which counts are a problem, so late and not done no longer shout over the rest. */
export const CountsLine = ({ due, done, late, notDone, open }: { due?: number; done: number; late: number; notDone: number; open?: number }) => (
  <p className="flex flex-wrap items-center gap-1.5">
    {due !== undefined && <BiPill tone="brand" icon={Clock3}>{due} due</BiPill>}
    <BiPill tone="good" icon={CheckCheck}>{done} done</BiPill>
    {late > 0 && <BiPill tone="bad" icon={TimerOff}>{late} late</BiPill>}
    {notDone > 0 && <BiPill tone="bad" icon={XCircle}>{notDone} not done</BiPill>}
    {open ? <BiPill tone="neutral" icon={CircleDashed} title="Still open: these count once their deadline passes">{open} open, not counted yet</BiPill> : null}
  </p>
);
