import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';
import type { OrgCounts } from '../orgCounts';

const LINKS = [
  { key: 'noStore', flag: 'nostore', what: 'no store' },
  { key: 'noDepartment', flag: 'nodept', what: 'no department' },
] as const;

/** Shown only while someone still needs a store or department. */
export const PlacingNotice = ({ counts }: { counts: OrgCounts }) => {
  const open = LINKS.filter(({ key }) => counts[key] > 0);
  if (open.length === 0) return null;
  return (
    <div className="flex flex-col rounded-lg bg-warning/10 px-3 sm:hidden">
      {open.map(({ key, flag, what }) => (
        <Link
          key={key}
          replace
          to={`?${new URLSearchParams({ tab: 'users', status: 'active', [flag]: '1' }).toString()}`}
          className="flex min-h-11 items-center justify-between gap-2 rounded-md text-sm font-display font-semibold text-warning outline-none transition-opacity duration-150 hover:opacity-80 focus-visible:ring-2 focus-visible:ring-warning/40"
        >
          {counts[key]} {counts[key] === 1 ? 'person has' : 'people have'} {what}
          <ChevronRight size={16} className="shrink-0" aria-hidden="true" />
        </Link>
      ))}
    </div>
  );
};
