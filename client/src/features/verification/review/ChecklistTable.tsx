import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { IconChip } from '../../../components';
import { VeryCriticalChip } from '../../checklist/instance/VeryCriticalChip';
import { groupStatus, type ChecklistGroup } from './checklistGroups';
import { groupSentText } from './groupSentText';
import { CARD_CLASS } from '@/components/card';

interface ChecklistTableProps {
  groups: readonly ChecklistGroup[];
  now: number;
  onOpen: (group: ChecklistGroup) => void;
}

const HEAD = 'px-4 py-2.5 text-right font-medium whitespace-nowrap first:text-left';
const FIGURE = 'px-4 py-2.5 text-right text-base font-display font-bold tabular-nums';

/** One line per checklist with its counts side by side, for wide screens. */
export const ChecklistTable = ({ groups, now, onOpen }: ChecklistTableProps) => (
  <div className={cn(CARD_CLASS, 'overflow-x-auto')}>
    <table className="w-full text-text">
      <caption className="sr-only">Checklists sent in for approval</caption>
      <thead>
        <tr className="t-meta font-display text-text-muted">
          <th scope="col" className={HEAD}>Checklist</th>
          <th scope="col" className={HEAD}>Status</th>
          <th scope="col" className={HEAD}>Total</th>
          <th scope="col" className={HEAD}>Approved</th>
          <th scope="col" className={HEAD}>Sent back</th>
          <td className="w-11" />
        </tr>
      </thead>
      <tbody>
        {groups.map((group) => {
          const { key, name, storeName, total, approved, sentBack } = group;
          const line = [storeName, groupSentText(group, now)].filter(Boolean).join(' · ');
          return (
            <tr key={key} onClick={() => onOpen(group)} className="cursor-pointer border-t border-border/50 transition-colors duration-150 ease-out pointer-fine:hover:bg-surface-hover/60">
              <th scope="row" className="px-4 py-2.5 text-left font-normal">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onOpen(group); }}
                  className="cursor-pointer rounded-md text-left t-card font-display font-semibold break-words outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
                >
                  {name}
                </button>
                {group.isVeryCritical && <p><VeryCriticalChip /></p>}
                {line && <p className="t-meta text-text-muted">{line}</p>}
              </th>
              <td className="px-4 py-2.5 text-right"><IconChip {...groupStatus(group)} /></td>
              <td className={FIGURE}>{total}</td>
              <td className={cn(FIGURE, approved > 0 ? 'text-success' : 'font-medium text-text-light')}>{approved || '–'}</td>
              <td className={cn(FIGURE, sentBack > 0 ? 'text-alert dark:text-danger' : 'font-medium text-text-light')}>{sentBack || '–'}</td>
              <td className="pr-3"><ChevronRight size={16} aria-hidden="true" className="ml-auto text-text-light" /></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);
