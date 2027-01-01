import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RowGroup } from '../../../components/form';
import type { ChecklistAlarm } from '../../../api/checklistInstances';
import { AlarmCard } from './AlarmCard';

interface AlarmStackProps {
  /** Most urgent first. */
  alarms: readonly ChecklistAlarm[];
  now: number;
  compact?: boolean;
  onOpen?: () => void;
  className?: string;
}

/** The most urgent alarm as a card, and the rest behind one line, so several alarms never push the page away. */
export const AlarmStack = ({ alarms, now, compact, onOpen, className }: AlarmStackProps) => {
  const [showAll, setShowAll] = useState(false);
  const others = alarms.length - 1;
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {(showAll ? alarms : alarms.slice(0, 1)).map((alarm) => <AlarmCard key={alarm.instanceId} alarm={alarm} now={now} compact={compact} onOpen={onOpen} />)}
      {others > 0 && (
        <RowGroup className="pl-0">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            aria-expanded={showAll}
            className="flex min-h-11 cursor-pointer items-center justify-between gap-2 px-4 text-sm font-display font-semibold text-text outline-none transition-colors duration-150 ease-out hover:bg-surface-hover/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40"
          >
            {showAll ? 'Show fewer alarms' : `${others} more ${others === 1 ? 'alarm' : 'alarms'}`}
            <ChevronDown size={16} aria-hidden="true" className={cn('transition-transform duration-150', showAll && 'rotate-180')} />
          </button>
        </RowGroup>
      )}
    </div>
  );
};
