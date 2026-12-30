import type { ReactNode } from 'react';
import { ArrowRight, BriefcaseBusiness, IdCard, Store, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, Segmented, SmoothRows } from '../../../components';
import { ImportCheck, ImportIssue } from '../../../components/importDialog';
import { resolveAvatarUrl } from '../../../lib/uploadsBase';
import type { AdminUser } from '../../../api/admin';
import { fullName } from './userDisplay';
import { canBeSame, type PlannedRow, type RowAction } from './userImportPlan';

type Planned = PlannedRow<AdminUser>;

interface FactProps {
  icon: LucideIcon;
  label: string;
  value: string;
  /** What it is in the app now, when saving changes it. */
  before?: string | null;
  strong?: boolean;
}

const Fact = ({ icon: Icon, label, value, before, strong = false }: FactProps) => (
  <span className="inline-flex min-w-0 max-w-full items-start gap-1.5">
    <Icon size={14} className="mt-0.5 shrink-0 text-text-light" aria-hidden />
    <span className="sr-only">{label}: </span>
    <span className="flex min-w-0 flex-wrap items-center gap-x-1.5">
      {before && (
        <>
          <span className="break-words line-through decoration-text-light"><span className="sr-only">from </span>{before}</span>
          <ArrowRight size={12} className="shrink-0 text-text-light" aria-hidden />
        </>
      )}
      <span className={cn('min-w-0 break-words', (strong || before) && 'font-semibold text-text')}>{value}</span>
    </span>
  </span>
);

interface PersonProps {
  name: string;
  email: string;
  avatar?: string | null;
  facts: readonly (FactProps | false | null | undefined)[];
  children?: ReactNode;
}

const Person = ({ name, email, avatar, facts, children }: PersonProps) => {
  const shown = facts.filter((f): f is FactProps => !!f);
  return (
    <>
      <Avatar name={name || email || '?'} src={resolveAvatarUrl(avatar)} size="md" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex min-w-0 flex-col">
          <span className="line-clamp-2 break-words t-card font-display font-semibold leading-snug text-text">{name || 'No name'}</span>
          <span className="line-clamp-1 break-all t-meta text-text-muted">{email || 'No email'}</span>
        </span>
        {shown.length > 0 && (
          <span className="flex flex-wrap gap-x-3 gap-y-1 t-meta leading-snug text-text-secondary">
            {shown.map((fact) => <Fact key={fact.label} {...fact} />)}
          </span>
        )}
        {children}
      </span>
    </>
  );
};

const CHOICES = [
  { value: 'skip', label: 'Leave out' },
  { value: 'update', label: 'Same person' },
  { value: 'add', label: 'Someone new', shortLabel: 'New' },
] as const;

interface RowProps {
  planned: Planned;
  store: string | null;
  /** How someone in the app is told apart: their name, email and store. */
  describe: (person: AdminUser) => string;
  onAction: (action: RowAction) => void;
}

/** One person of the file: ticked, left out, or, when they may be in the app already, asked about. */
const ImportRow = ({ planned, store, describe, onAction }: RowProps) => {
  const { row, kind, action, person, current, occupation, employeeId, idProblem, otherName, problem } = planned;
  const updating = kind === 'update' && person;

  const who = updating ? (
    <Person
      name={fullName(person)}
      email={person.email}
      avatar={person.avatarUrl}
      facts={[
        occupation ? { icon: BriefcaseBusiness, label: 'Designation', value: occupation, before: current, strong: true } : !!current && { icon: BriefcaseBusiness, label: 'Designation', value: current },
        !!employeeId && { icon: IdCard, label: 'Employee ID', value: employeeId, before: person.employeeId, strong: true },
      ]}
    >
      {current && occupation && !action && <ImportIssue tone="check">Tick to change the designation.</ImportIssue>}
      {otherName && <ImportIssue tone="check">Your file calls them {fullName(row)}. Tick only if this is the same person.</ImportIssue>}
      {idProblem && <ImportIssue tone="check">{idProblem}. Their ID stays as it is.</ImportIssue>}
    </Person>
  ) : (
    <Person
      name={fullName(row)}
      email={row.email}
      facts={[
        !!row.occupation && { icon: BriefcaseBusiness, label: 'Designation', value: row.occupation },
        !!row.employeeId && !idProblem && { icon: IdCard, label: 'Employee ID', value: row.employeeId },
        !!store && { icon: Store, label: 'Store', value: store },
      ]}
    >
      {kind === 'blocked' && <ImportIssue tone="fix">Row {row.rowIndex}: {problem}</ImportIssue>}
      {kind === 'check' && person && <ImportIssue tone="check">Looks like {describe(person)}{current ? `, ${current}` : ''}.</ImportIssue>}
      {idProblem && kind !== 'blocked' && <ImportIssue tone="check">{idProblem}. They get the next free one.</ImportIssue>}
    </Person>
  );

  if (kind === 'check') {
    return (
      <div className="flex flex-col gap-3 py-3">
        <div className="flex items-start gap-3">{who}</div>
        <Segmented
          label={`Who is ${fullName(row)}?`}
          options={CHOICES.filter(({ value }) => value === 'skip' || (value === 'update' ? canBeSame(planned) : !problem))}
          value={action ?? 'skip'}
          onChange={(value) => onAction(value === 'skip' ? null : value)}
          className="w-full whitespace-nowrap sm:w-fit max-sm:[&>button]:flex-1"
        />
      </div>
    );
  }

  const blocked = kind === 'blocked';
  const picked = action !== null;
  return (
    <label className={cn('flex items-start gap-3 py-3 transition-opacity duration-200 ease-out', blocked ? 'cursor-not-allowed' : 'cursor-pointer', !picked && !blocked && 'opacity-70')}>
      {/* The tick sits level with the middle of the photo. */}
      <span className="flex h-10 items-center">
        <ImportCheck checked={picked} disabled={blocked} onChange={(next) => onAction(next ? (updating ? 'update' : 'add') : null)} />
      </span>
      {who}
    </label>
  );
};

interface UserImportListProps extends Pick<RowProps, 'describe'> {
  label: string;
  rows: readonly Planned[];
  storeOf: (planned: Planned) => string | null;
  onAction: (rowIndex: number, action: RowAction) => void;
}

/** One group of people from the file, as rows with a line between them. */
export const UserImportList = ({ label, rows, storeOf, describe, onAction }: UserImportListProps) => (
  <SmoothRows label={label} items={rows} rowKey={({ row }) => row.rowIndex} className="flex flex-col divide-y divide-border/60 rounded-xl border border-border/60 bg-surface px-3">
    {(planned) => (
      <ImportRow planned={planned} store={storeOf(planned)} describe={describe} onAction={(action) => onAction(planned.row.rowIndex, action)} />
    )}
  </SmoothRows>
);
