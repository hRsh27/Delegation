import { Link } from 'react-router';
import { ClipboardCheck, ClipboardList, ListTodo, TicketCheck, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { badgeSummary, useNavBadges, type NavBadgeMap } from '../../components/layout/useNavBadges';
import { RollingCount } from '../../components/rollingCount';

const SECTIONS: { to: keyof NavBadgeMap; label: string; icon: LucideIcon }[] = [
  { to: '/tasks', label: 'Delegations', icon: ClipboardList },
  { to: '/tickets', label: 'Tickets', icon: TicketCheck },
  { to: '/checklists', label: 'Checklists', icon: ClipboardCheck },
  { to: '/todo', label: 'To-do', icon: ListTodo },
];

export const AttentionStrip = ({ onNavigate }: { onNavigate: () => void }) => {
  const badges = useNavBadges();
  const active = SECTIONS.filter((s) => badges[s.to].due + badges[s.to].overdue > 0);
  if (active.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 px-4 py-3 border-b border-border/60 shrink-0 bg-surface-hover/40">
      <p className="t-meta font-display font-bold text-text-secondary">Needs your attention</p>
      <ul className="grid grid-cols-2 gap-2">
        {active.map(({ to, label, icon: Icon }) => {
          const badge = badges[to];
          const late = badge.overdue > 0;
          const count = late ? badge.overdue : badge.due;
          return (
            <li key={to}>
              <Link
                to={to}
                onClick={onNavigate}
                aria-label={`${label}, ${badgeSummary(badge)}`}
                className={cn(
                  'flex min-h-9 pointer-coarse:min-h-11 items-center gap-2 rounded-xl border px-2.5 t-meta max-[359px]:gap-1 max-[359px]:px-2 font-display font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40',
                  late ? 'border-danger/30 bg-danger/10 text-danger hover:bg-danger/15' : 'border-primary-500/25 bg-primary-500/10 text-primary-700 hover:bg-primary-500/15 dark:text-primary-300',
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                <span className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 tabular-nums font-bold text-white', late ? 'bg-danger' : 'bg-primary-600 dark:bg-primary-500')}>
                  <RollingCount value={count} max={99} />
                </span>
                <span className="sr-only">{late ? 'overdue' : 'pending'}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
