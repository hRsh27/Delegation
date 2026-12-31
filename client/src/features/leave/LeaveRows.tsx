import { memo } from 'react';
import { Avatar, HodLateLine } from '../../components';
import { cn } from '@/lib/utils';
import { DecisionTimeChip } from './DecisionTimeChip';
import { useSharedNow } from '../../lib/useSharedNow';
import { HOD_LEAVE_ASK, decisionTime, hodWaitOfLeave, isAwaitingDecision, leaveDays, leaveRange, stillOpenText, type LeaveViewProps } from './leaveDisplay';
import { LeaveActionButtons } from './LeaveActionButtons';
import { LeaveSection } from './LeaveSection';
import { LeaveStatusChip } from './LeaveStatusChip';

export const LeaveRows = memo(({ groups, today, isBusy, actionsFor }: LeaveViewProps) => {
  const now = useSharedNow();
  return (
    <>
      {groups.map((group) => (
        <LeaveSection key={group.key} group={group.key} count={group.entries.length}>
          <ul className="flex flex-col gap-2">
            {group.entries.map((entry) => {
              const work = stillOpenText(entry, today);
              const hodWait = hodWaitOfLeave(entry, now);
              const busy = isBusy(entry.id);
              return (
                <li
                  key={entry.id}
                  aria-busy={busy || undefined}
                  className={cn('flex flex-wrap items-center gap-3 rounded-lg border border-border/60 bg-surface p-2.5 transition-[border-color,opacity] duration-150 ease-out hover:border-border-hover sm:px-3', decisionTime(entry, now)?.late && isAwaitingDecision(entry) && 'border-alert/50 hover:border-alert', busy && 'pointer-events-none opacity-60')}
                >
                  <span className={cn('flex shrink-0', entry.mine && 'max-sm:hidden')}><Avatar name={entry.userName} size="sm" /></span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="line-clamp-2 t-card font-display font-bold text-text">{entry.mine ? `${entry.userName} (you)` : entry.userName}</span>
                    <span className="line-clamp-2 t-meta font-display tabular-nums text-text-muted">
                      {leaveRange(entry)}, {leaveDays(entry)}
                      <span className="hidden sm:inline">{` · ${entry.departmentName ?? 'No department'}`}</span>
                    </span>
                    {entry.autoApproved && <span className="t-meta font-display text-text-muted">Approved automatically</span>}
                    {work && <span className="line-clamp-2 t-meta font-display text-text-secondary">Still open: {work}</span>}
                  </div>
                  <span className={cn('flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center', entry.mine && 'max-sm:order-last max-sm:w-full max-sm:flex-row')}>
                    {/* On a phone the time left already says it is waiting. */}
                    <span className={cn('flex', isAwaitingDecision(entry) && 'max-sm:hidden')}><LeaveStatusChip entry={entry} today={today} iconOnlyOnMobile /></span>
                    <DecisionTimeChip entry={entry} />
                  </span>
                  <LeaveActionButtons entry={entry} actions={actionsFor(entry)} />
                  {hodWait && <HodLateLine wait={hodWait} ask={HOD_LEAVE_ASK} className="order-last w-full" />}
                </li>
              );
            })}
          </ul>
        </LeaveSection>
      ))}
    </>
  );
});
LeaveRows.displayName = 'LeaveRows';
